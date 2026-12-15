import { applyMove, legalMoves, serialize, PIECE } from '@core/index';
import { chooseMove, evaluate, levels, limits, isDifficulty } from '../../ai/computer';
import { fixtureState } from '../../ui/__tests__/gameFixtures';
import { createLibrary, decode, encode, gameKey } from '../persistence';
import { defaults } from '../settings';
const ebony = { turn: 'ebony' } as const;
const position = fixtureState({ b5: 'x', j5: 'x', l1: 'o', f3: 'o' }, ebony);
const fixed = { now: () => 0, random: () => 0.4 };
jest.setTimeout(30000);
describe.each(levels)('%s', (level) => {
  it('chooses a legal complete move without mutating the input', async () => {
    const before = serialize(position);
    const move = await chooseMove(position, level, fixed);
    expect(legalMoves(position)).toContainEqual(move);
    expect(serialize(position)).toBe(before);
    expect(applyMove(position, move!).turn).toBe('ivory');
  });
  it('must finish the forced chain and promote through the engine', async () => {
    const state = fixtureState({ b5: 'x', c4: 'o', e2: 'o' }, ebony);
    const chosen = await chooseMove(state, level);
    expect(chosen?.captures).toHaveLength(2);
    const end = applyMove(state, chosen!);
    expect(end.board[137]).toBe(PIECE.ebonyKing);
    expect(end.status.kind).toBe('win');
    expect(end.ply).toBe(1);
    expect(end.captured.ebony).toBe(2);
  });
  it('obeys compulsory backward captures and flying king landings', async () => {
    const reverse = fixtureState({ d7: 'x', c8: 'o' }, ebony);
    expect((await chooseMove(reverse, level))?.captures).toHaveLength(1);
    const king = fixtureState({ b5: 'X', e8: 'o' }, ebony);
    const move = await chooseMove(king, level, fixed);
    expect(move?.captures).toHaveLength(1);
    expect(legalMoves(king)).toContainEqual(move);
  });
  it('persists the level and the exact pending computer turn', async () => {
    const data = new Map<string, string>();
    const disk = {
      getItem: async (key: string) => data.get(key) ?? null,
      setItem: async (key: string, v: string) => {
        data.set(key, v);
      },
    };
    const db = createLibrary(disk);
    await db.load();
    db.start(defaults.names, level);
    const start = db.snapshot().match!.engine;
    const next = applyMove(start, legalMoves(start)[0]!);
    db.commit(start, next);
    db.rename({ ivory: 'Nila', ebony: 'Ravi' });
    await db.flush();
    const cold = createLibrary(disk);
    await cold.load();
    expect(cold.snapshot().match).toMatchObject({
      difficulty: level,
      mode: 'computer',
      names: { ivory: 'Nila', ebony: 'Computer' },
      engine: next,
    });
    cold.commit(cold.snapshot().match!.engine, start, true);
    await cold.flush();
    expect(decode(data.get(gameKey)!)).toMatchObject({ difficulty: level, engine: start });
  });
});
it('rejects invalid difficulty records and mismatched modes', () => {
  expect(isDifficulty('Unknown')).toBe(false);
  const common = {
    created: 1,
    saved: 2,
    engine: position,
    names: { ivory: 'A', ebony: 'Computer' },
  };
  expect(() => decode(encode({ ...common, mode: 'computer' }))).toThrow();
  expect(() => decode(encode({ ...common, mode: 'local', difficulty: 'Hard' }))).toThrow();
  expect(() =>
    decode(encode({ ...common, mode: 'computer', difficulty: 'Hard', names: defaults.names })),
  ).toThrow();
});
it('never searches finished matches', async () => {
  const draw = fixtureState({ b5: 'X', l1: 'O' }, ebony);
  expect(evaluate(draw)).toBe(0);
  expect(await chooseMove(draw, 'Expert')).toBeNull();
  const win = fixtureState({ b5: 'x' });
  expect(evaluate(win)).toBeLessThan(-90000);
  expect(await chooseMove(win, 'Easy')).toBeNull();
});
it('makes Easy variable and increases search budgets', async () => {
  const a = await chooseMove(position, 'Easy', { random: () => 0 }),
    b = await chooseMove(position, 'Easy', { random: () => 0.999 });
  expect(a).not.toEqual(b);
  expect(levels.map((level) => limits[level].depth)).toEqual([0, 2, 4, 7]);
});
it('returns a legal fallback at the deadline and cancels across a yield', async () => {
  let time = 0;
  expect(legalMoves(position)).toContainEqual(
    await chooseMove(position, 'Medium', { now: () => (time += 500) }),
  );
  let stopped = false;
  time = 0;
  const result = await chooseMove(position, 'Hard', {
    now: () => (time += 4),
    pause: async () => {
      stopped = true;
    },
    cancelled: () => stopped,
  });
  expect(stopped).toBe(true);
  expect(result).toBeNull();
  expect(await chooseMove(position, 'Expert', { cancelled: () => true })).toBeNull();
});
it.each(['Medium', 'Hard', 'Expert'] as const)(
  '%s promotes when offered safe material gain',
  async (level) => {
    const state = fixtureState({ c2: 'x', b9: 'x', l1: 'o', h3: 'o' }, ebony);
    expect((await chooseMove(state, level, fixed))?.promotes).toBe(true);
  },
);
