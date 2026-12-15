import { applyMove, legalMoves, undo, serialize, type GameState } from '@core/index';
import {
  createLibrary,
  gameKey,
  settingsKey,
  decode,
  encode,
  unfinished,
  type Match,
} from '../persistence';
import { defaults, cleanNames, parseSettings } from '../settings';
import { createGameSession, tapSquare } from '../gameSession';
import { fixtureState, squareIndex } from '../../ui/__tests__/gameFixtures';
import { createSounds } from '../../audio/sounds';
import { bindSound } from '../bindSound';

function memory() {
  const data = new Map<string, string>();
  const getItem = jest.fn(async (key: string) => data.get(key) ?? null);
  const setItem = jest.fn(async (key: string, value: string) => {
    data.set(key, value);
  });
  return { data, getItem, setItem };
}
const names = { ivory: 'Nila', ebony: 'Ravi' };
const initial = createGameSession().engineState;
const move = (state: GameState) => applyMove(state, legalMoves(state)[0]!);
function match(engine = initial): Match {
  return { mode: 'local', created: 1, saved: 2, names, engine };
}
describe('single local match', () => {
  it('loads once and stays empty on a fresh install', async () => {
    const disk = memory(),
      db = createLibrary(disk);
    expect(db.snapshot().ready).toBe(false);
    await Promise.all([db.load(), db.load()]);
    expect(db.snapshot()).toMatchObject({ ready: true, match: null, settings: defaults });
    expect(disk.getItem).toHaveBeenCalledTimes(3);
    expect(disk.getItem.mock.calls.map(([key]) => key)).toEqual([
      settingsKey,
      gameKey,
      'sl.history',
    ]);
    await db.flush();
    expect(disk.setItem).not.toHaveBeenCalled();
  });
  it('serializes the full engine state after turns, undo and restart', async () => {
    const disk = memory(),
      db = createLibrary(disk);
    await db.load();
    db.start(names);
    await db.flush();
    const first = db.snapshot().match!;
    expect(decode(disk.data.get(gameKey)!)).toEqual(first);
    const second = move(first.engine),
      third = move(second);
    db.commit(first.engine, second);
    db.commit(second, third);
    await db.flush();
    const cold = createLibrary(disk);
    await cold.load();
    const restored = cold.snapshot().match!;
    expect(serialize(restored.engine)).toEqual(serialize(third));
    expect(restored.names).toEqual(names);
    expect(undo(restored.engine)).toEqual(second);
    cold.commit(restored.engine, undo(restored.engine));
    await cold.flush();
    expect(decode(disk.data.get(gameKey)!).engine.turn).toBe('ebony');
    cold.commit(cold.snapshot().match!.engine, initial, true);
    await cold.flush();
    expect(decode(disk.data.get(gameKey)!).engine).toEqual(initial);
  });
  it('does not persist the chain prefix or count a jump twice', async () => {
    const disk = memory();
    const engine = fixtureState({ b5: 'o', c6: 'x', e8: 'x', l1: 'X' });
    disk.data.set(gameKey, encode(match(engine)));
    const db = createLibrary(disk);
    await db.load();
    let s = createGameSession(db.snapshot().match!.engine);
    function tap(r: number, c: number) {
      const prev = s;
      s = tapSquare(s, squareIndex(r, c));
      db.commit(prev.engineState, s.engineState);
    }
    tap(7, 1);
    tap(5, 3);
    expect(s.pendingPath).toHaveLength(1);
    await db.flush();
    expect(disk.setItem).not.toHaveBeenCalled();
    const cold = createLibrary(disk);
    await cold.load();
    expect(cold.snapshot().match!.engine).toEqual(engine);
    tap(3, 5);
    await db.flush();
    expect(disk.setItem).toHaveBeenCalledTimes(1);
    const end = decode(disk.data.get(gameKey)!).engine;
    expect(end.captured.ivory).toBe(2);
    expect(end.turn).toBe('ebony');
    expect(end.board[143]).toBe(engine.board[143]);
    expect(undo(end)).toEqual(engine);
  });
  it('never resumes a terminal position', async () => {
    const disk = memory(),
      db = createLibrary(disk);
    disk.data.set(gameKey, encode(match(fixtureState({ b5: 'o' }))));
    await db.load();
    expect(db.snapshot().match).toBeNull();
    expect(unfinished(match(fixtureState({ b5: 'O', l1: 'X' })))).toBe(false);
  });
  it('serializes writes, coalesces bursts and ignores stale callbacks after replacement', async () => {
    const disk = memory(),
      db = createLibrary(disk);
    await db.load();
    let release!: () => void;
    disk.setItem.mockImplementationOnce(async (key, value) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      disk.data.set(key, value);
    });
    db.start(names);
    await Promise.resolve();
    const old = db.snapshot().match!.engine;
    db.commit(old, move(old));
    db.start(defaults.names);
    db.commit(old, move(old));
    expect(disk.setItem).toHaveBeenCalledTimes(1);
    release();
    await db.flush();
    await db.flush();
    expect(disk.setItem).toHaveBeenCalledTimes(2);
    expect(decode(disk.data.get(gameKey)!)).toEqual(db.snapshot().match);
    expect(db.snapshot().match!.names).toEqual(defaults.names);
  });
  it('separates future names, live names, settings reset and sound on reload', async () => {
    const disk = memory(),
      db = createLibrary(disk),
      sound = createSounds();
    disk.data.set(settingsKey, JSON.stringify({ ...defaults, sound: false }));
    const disconnect = bindSound(db, sound);
    await db.load();
    expect(sound.isEnabled()).toBe(false);
    sound.toggle();
    expect(db.snapshot().settings.sound).toBe(true);
    db.rename(names);
    db.start(names);
    db.configure({ ...defaults, names: defaults.names, sound: false });
    expect(sound.isEnabled()).toBe(false);
    expect(db.snapshot().match!.names).toEqual(names);
    db.rename(names);
    db.rename({ ivory: '  Mira ', ebony: '' });
    db.configure(defaults);
    await db.flush();
    const other = createLibrary(disk);
    await other.load();
    expect(other.snapshot().settings).toEqual(defaults);
    expect(other.snapshot().match!.names).toEqual({ ivory: 'Mira', ebony: 'Ebony' });
    sound.toggle();
    await db.flush();
    disconnect();
    const cold = createLibrary(disk);
    await cold.load();
    expect(cold.snapshot().settings.sound).toBe(false);
  });
  it('recovers independent read errors and retries writes without losing the live game', async () => {
    const disk = memory();
    disk.getItem.mockRejectedValue(Error());
    disk.setItem.mockRejectedValue(Error());
    const db = createLibrary(disk);
    await db.load();
    expect(db.snapshot().gameError).toMatch(/restore/);
    expect(db.snapshot().settingsError).toMatch(/unavailable/);
    db.start(names);
    db.configure(defaults);
    await db.flush();
    expect(db.snapshot().gameError).toMatch(/failed/);
    expect(db.snapshot().settingsError).toMatch(/saved/);
    const old = db.snapshot().match!.engine;
    db.commit(old, move(old));
    disk.setItem.mockImplementation(async (k, v) => {
      disk.data.set(k, v);
    });
    await db.flush();
    expect(db.snapshot().gameError + db.snapshot().settingsError).toBe('');
    expect(decode(disk.data.get(gameKey)!).engine.ply).toBe(1);
  });
  it.each(['', '{', 'null', '{}', encode(match()).slice(0, -3)])(
    'rejects broken data %#',
    async (raw) => {
      const disk = memory();
      disk.data.set(gameKey, raw);
      const db = createLibrary(disk);
      await db.load();
      expect(db.snapshot().match).toBeNull();
      expect(db.snapshot().gameError).toMatch(/restore/);
    },
  );
  it.each([
    { version: 2 },
    { rules: '0' },
    { mode: 'online' },
    { names: null },
    { names: { ivory: 3 } },
    { names: { ivory: 'A', ebony: 1 } },
    { names: { ivory: '', ebony: 'B' } },
    { names: { ivory: 'A', ebony: ' ' } },
    { created: 0 },
    { created: null },
    { saved: 0 },
    { saved: null },
    { engine: null },
    { check: -1 },
  ])('rejects malformed envelope %#', (bad) => {
    expect(() => decode(JSON.stringify({ ...JSON.parse(encode(match())), ...bad }))).toThrow();
  });
  it('rejects invalid boards, missing history and broken snapshots even with a matching checksum', () => {
    const next = move(initial);
    for (const engine of [
      { ...next, board: [] },
      { ...next, history: [] },
      { ...next, history: [{ ...initial, ply: 5 }] },
    ]) {
      expect(() => decode(encode(match(engine)))).toThrow();
    }
  });
});
describe('settings format', () => {
  it.each([
    null,
    '{',
    'null',
    '{}',
    '{"version":2}',
    '{"version":1,"sound":"yes"}',
    '{"version":1,"sound":false,"names":null}',
  ])('defaults unsupported settings %#', (raw) => expect(parseSettings(raw)).toEqual(defaults));
  it('normalizes optional names and limits code points', () => {
    expect(cleanNames({ ivory: '  Nila   D  ', ebony: '  ' })).toEqual({
      ivory: 'Nila D',
      ebony: 'Ebony',
    });
    expect(cleanNames({ ivory: 'a'.repeat(24), ebony: 'B' }).ivory).toHaveLength(20);
  });
});
it('marks a newly won game complete and starts a fresh save on Play Again', async () => {
  const disk = memory();
  disk.data.set(gameKey, encode(match(fixtureState({ b5: 'o', c6: 'x' }))));
  const db = createLibrary(disk);
  await db.load();
  const before = db.snapshot().match!.engine;
  const win = move(before);
  db.commit(before, win);
  await db.flush();
  expect(decode(disk.data.get(gameKey)!).engine.status.kind).toBe('win');
  const cold = createLibrary(disk);
  await cold.load();
  expect(cold.snapshot().match).toBeNull();
  db.commit(win, initial, true);
  await db.flush();
  expect(unfinished(decode(disk.data.get(gameKey)!))).toBe(true);
});
it('writes a newer position even if the preceding in-flight write fails', async () => {
  const disk = memory(),
    db = createLibrary(disk);
  await db.load();
  disk.setItem.mockRejectedValueOnce(Error());
  db.start(names);
  await Promise.resolve();
  db.start(defaults.names);
  await db.flush();
  expect(decode(disk.data.get(gameKey)!).names).toEqual(defaults.names);
  expect(db.snapshot().gameError).toBe('');
});
