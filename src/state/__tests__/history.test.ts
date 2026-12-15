import { applyMove, legalMoves, undo, serialize, type Color } from '@core/index';
import { fixtureState } from '../../ui/__tests__/gameFixtures';
import { defaults } from '../settings';
import { createLibrary, encode, gameKey, type Match } from '../persistence';
import {
  checksum,
  result,
  historyKey,
  encodeHistory,
  decodeHistory,
  outcome,
  type Result,
} from '../history';
import { pack, unpack, pathCode } from '../replay';
import { statistics } from '../stats';

const start = fixtureState({ b5: 'o', c6: 'x', e8: 'x' });
const move = legalMoves(start)[0]!;
const end = applyMove(start, move);
const base: Match = {
  id: 'one',
  mode: 'local',
  names: defaults.names,
  created: 1,
  saved: 2,
  engine: start,
};
const row = result({ ...base, engine: end })!;
function disk() {
  const data = new Map([[gameKey, encode(base)]]);
  return {
    data,
    getItem: jest.fn(async (k: string) => data.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => {
      data.set(k, v);
    }),
  };
}
async function setup(computer?: Color) {
  const store = disk();
  if (computer)
    store.data.set(
      gameKey,
      encode({
        ...base,
        mode: 'computer',
        computerSide: computer,
        difficulty: 'Hard',
        names: { ...base.names, [computer]: 'Computer' },
      }),
    );
  let now = 0;
  const db = createLibrary(store, () => now);
  await db.load();
  const initial = db.snapshot().match!.engine;
  return {
    db,
    store,
    tick: (ms: number) => (now += ms),
    finish: () => db.commit(initial, end, false, move),
  };
}
it.each([undefined, 'ivory', 'ebony'] as const)(
  'persists one terminal result against %s',
  async (side) => {
    const { db, store, finish } = await setup(side);
    finish();
    finish();
    await db.flush();
    const cold = createLibrary(store);
    await cold.load();
    expect(cold.snapshot().history).toHaveLength(1);
    expect(cold.snapshot().history[0]).toMatchObject({
      winner: 'ivory',
      computer: side ?? null,
      turns: 1,
      reason: 'all-captured',
      captured: { ivory: 2 },
      remaining: { ebony: 0 },
    });
    expect(cold.snapshot().match).toBeNull();
    expect(statistics(cold.snapshot().history)).toMatchObject({
      wins: side === 'ebony' ? 1 : 0,
      losses: side === 'ivory' ? 1 : 0,
    });
  },
);
it('undo removes the ending and re-finishing replaces it', async () => {
  const { db, finish } = await setup();
  finish();
  const back = undo(end);
  db.commit(end, back);
  expect(db.snapshot().history).toEqual([]);
  db.commit(back, end);
  expect(db.snapshot().history).toHaveLength(1);
  db.commit(end, start, true);
  expect(db.snapshot().history).toHaveLength(1);
  expect(db.snapshot().match!.id).not.toBe('one');
});
it('ignores abandoned, restarted and nonterminal positions', async () => {
  const { db, tick } = await setup();
  db.active(true);
  tick(20);
  db.commit(db.snapshot().match!.engine, start, true);
  expect(db.snapshot().match!.duration).toBe(0);
  db.start(defaults.names);
  expect(db.snapshot().history).toEqual([]);
  expect(outcome(start)).toBeNull();
  expect(result({ ...base, engine: { ...start, status: end.status } })).toBeNull();
});
it('pauses across background and menu, restores time and ignores backwards ticks', async () => {
  const { db, store, tick } = await setup('ivory');
  tick(100);
  db.active(true);
  tick(100);
  db.active(true);
  tick(50);
  db.active(false);
  db.active(false);
  tick(800);
  db.active(true);
  tick(-10);
  db.active(false);
  await db.flush();
  const cold = createLibrary(store, () => tick(0));
  await cold.load();
  expect(cold.snapshot().match!.duration).toBe(150);
  tick(5000);
  cold.active(true);
  tick(300);
  cold.commit(cold.snapshot().match!.engine, end);
  tick(300);
  cold.active(false);
  expect(cold.snapshot().history[0]!.duration).toBe(450);
});
it('restores only unique valid rows and isolates replay damage', () => {
  const data = JSON.parse(encodeHistory([row, row, { ...row, id: 'two' }]));
  data.records[0].replay = 'broken';
  data.records.unshift(null, {}, { ...data.records[0], check: -1 });
  const rows = decodeHistory(JSON.stringify(data));
  expect(rows).toHaveLength(2);
  expect(rows[0]!.replay).toBeNull();
  expect(unpack(rows[1]!)).toHaveLength(2);
});
it.each([
  { created: -1 },
  { winner: 'bad' },
  { reason: 'bad' },
  { remaining: { ivory: 31, ebony: 0 } },
  { names: null },
  { mode: 'online' },
  { id: '' },
  { difficulty: 'Hard' },
  { duration: -1 },
  { rules: 'old' },
])('rejects even rechecked invalid fields %#', (bad) => {
  const data = JSON.parse(encodeHistory([row]));
  const r = data.records[0];
  Object.assign(r.item, bad);
  r.check = checksum(JSON.stringify(r.item));
  expect(decodeHistory(JSON.stringify(data))).toEqual([]);
});
it('keeps newest 200 with a bounded storage footprint', () => {
  const batch = Array.from({ length: 201 }, (_, i) => ({ ...row, id: String(i), finished: i + 1 }));
  const rows = decodeHistory(encodeHistory(batch));
  expect(rows).toHaveLength(200);
  expect(rows[0]!.id).toBe('200');
  expect(rows.at(-1)!.id).toBe('1');
  expect(Buffer.byteLength(encodeHistory(rows))).toBeLessThan(1500000);
});
it('recovers a broken envelope', async () => {
  const store = disk();
  store.data.set(historyKey, '{}');
  const db = createLibrary(store);
  await db.load();
  expect(db.snapshot().historyError).toMatch(/damaged/);
  db.commit(db.snapshot().match!.engine, end);
  await db.flush();
  expect(db.snapshot().historyError).toBe('');
});
it('merges prior rows after a transient read failure', async () => {
  const store = disk();
  store.data.set(historyKey, encodeHistory([{ ...row, id: 'older' }]));
  store.getItem
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(encode(base))
    .mockRejectedValueOnce(Error());
  const db = createLibrary(store);
  await db.load();
  db.commit(db.snapshot().match!.engine, end);
  await db.flush();
  expect(db.snapshot().history).toHaveLength(2);
});
it('retries failed writes and deletes independently of the active slot', async () => {
  const { db, store, finish } = await setup();
  const write = store.setItem.getMockImplementation()!;
  store.setItem.mockImplementation(async (k, v) => {
    if (k === historyKey) throw Error();
    await write(k, v);
  });
  finish();
  await db.flush();
  expect(db.snapshot().historyError).toMatch(/saved/);
  store.setItem.mockImplementation(write);
  db.start(defaults.names);
  await db.flush();
  const active = store.data.get(gameKey);
  db.remove(row.id);
  await db.flush();
  expect(statistics(db.snapshot().history).played).toBe(0);
  db.clear();
  await db.flush();
  expect(store.data.get(gameKey)).toBe(active);
  expect(decodeHistory(store.data.get(historyKey)!)).toEqual([]);
});
it('deletion wins over a delayed insertion', async () => {
  const { db, store, finish } = await setup();
  let release!: () => void;
  const write = store.setItem.getMockImplementation()!;
  store.setItem.mockImplementation(async (k, v) => {
    if (k === historyKey && !release) await new Promise<void>((resolve) => (release = resolve));
    await write(k, v);
  });
  finish();
  await Promise.resolve();
  db.clear();
  release();
  await db.flush();
  expect(decodeHistory(store.data.get(historyKey)!)).toEqual([]);
});
it('records king-only draws and promotion through engine moves', () => {
  const before = fixtureState({ b11: 'o', l1: 'X' });
  const after = applyMove(before, legalMoves(before)[0]!);
  const draw = result({ ...base, engine: after })!;
  expect(draw).toMatchObject({ winner: null, reason: 'king-only' });
  expect(unpack(draw)![1]!.engineState.board).toContain(2);
});
it('reconstructs exact start, capture path and ending from snapshots or explicit paths', () => {
  for (const replay of [pack(end), pack(end, [pathCode(move)])]) {
    const frames = unpack({ ...row, replay })!;
    expect(serialize(frames[0]!.engineState)).toBe(serialize(start));
    expect(serialize(frames[1]!.engineState)).toBe(serialize(end));
    expect(frames[1]!.lastMove!.path).toEqual(move.path);
  }
});
it.each([
  null,
  'oops',
  'bad|moves|extra',
  serialize(end) + '|1',
  serialize(start) + '|85.85',
  serialize(start) + '|' + pathCode(move),
])('rejects invalid or mismatched replay %#', (replay) =>
  expect(unpack({ ...row, turns: 2, replay })).toBeNull(),
);
it('rejects impossible snapshot transitions', () =>
  expect(pack({ ...end, board: start.board })).toBeNull());
it('calculates both streaks, draws in denominator, times and separate local wins', () => {
  const win: Result = {
    ...row,
    computer: 'ebony',
    mode: 'computer',
    duration: 1000,
    difficulty: 'Easy',
  };
  const draw: Result = { ...win, winner: null, reason: 'king-only', duration: 2000 };
  const loss: Result = { ...win, winner: 'ebony' };
  expect(statistics([win, draw, win, win, loss])).toMatchObject({
    played: 5,
    wins: 3,
    losses: 1,
    draws: 1,
    rate: 60,
    current: 1,
    longest: 2,
    total: 6000,
    average: 1200,
  });
  expect(statistics([row, { ...row, winner: 'ebony' }])).toMatchObject({
    ivory: 1,
    ebony: 1,
    wins: 0,
  });
  expect(statistics([])).toMatchObject({ rate: 0, average: 0, current: 0 });
});

describe('interrupted result delivery', () => {
  it('recovers exactly once when only the terminal write survived', async () => {
    const { db, store, finish } = await setup('ivory');
    finish();
    await db.flush();
    store.data.delete(historyKey);
    for (let i = 0; i < 2; i++) {
      const cold = createLibrary(store);
      await cold.load();
      await cold.flush();
      expect(cold.snapshot().match).toBeNull();
      expect(cold.snapshot().history).toHaveLength(1);
      expect(cold.snapshot().history[0]).toMatchObject({
        id: 'one',
        computer: 'ivory',
        winner: 'ivory',
      });
    }
  });
  it.each(['delete', 'clear'])('respects intentional %s on relaunch', async (action) => {
    const { db, store, finish } = await setup();
    finish();
    await db.flush();
    if (action === 'delete') db.remove('one');
    else db.clear();
    await db.flush();
    const cold = createLibrary(store);
    await cold.load();
    expect(cold.snapshot().history).toEqual([]);
  });
  it('distinguishes a second finish after undo and preserves earlier games', async () => {
    const { db, store, finish } = await setup();
    finish();
    await db.flush();
    const back = undo(end);
    db.commit(end, back);
    await db.flush();
    const old = JSON.parse(store.data.get(historyKey)!);
    const active = createLibrary(store);
    await active.load();
    expect(active.snapshot().history).toEqual([]);
    expect(active.snapshot().match).not.toBeNull();
    db.commit(back, end, false, move);
    await db.flush();
    store.data.set(historyKey, encodeHistory([{ ...row, id: 'previous' }], old.receipt));
    const cold = createLibrary(store);
    await cold.load();
    expect(cold.snapshot().history.map((r) => r.id)).toEqual(['one', 'previous']);
  });
  it('does not import unmarked legacy completions', async () => {
    const store = disk();
    store.data.set(gameKey, encode({ ...base, engine: end }));
    const cold = createLibrary(store);
    await cold.load();
    expect(cold.snapshot().history).toEqual([]);
  });
});
