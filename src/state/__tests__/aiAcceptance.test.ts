import { applyMove, legalMoves } from '@core/index';
import { chooseMove, levels } from '../../ai/computer';
import { fixtureState } from '../../ui/__tests__/gameFixtures';
import { createLibrary, decode, encode } from '../persistence';
import { defaults } from '../settings';
const ebony = { turn: 'ebony' } as const;
const branch = fixtureState({ d7: 'x', c6: 'o', e6: 'o', g4: 'o', l1: 'o' }, ebony);
const promotion = fixtureState({ c2: 'x', b9: 'x', l1: 'o', h3: 'o' }, ebony);
it.each(levels)('%s plays a legal branch, respects blockade and both draws', async (level) => {
  const options = { random: () => 0.1, now: () => 0 };
  const moves = legalMoves(branch);
  expect(moves.map((m) => m.captures.length).sort()).toEqual([1, 2]);
  const choice = await chooseMove(branch, level, options);
  expect(moves).toContainEqual(choice);
  expect(choice?.captures).toHaveLength(2);
  for (const position of [
    fixtureState({ a12: 'x', b11: 'o', c10: 'o' }, ebony),
    fixtureState({ b5: 'X', l1: 'O' }, ebony),
    fixtureState({ b5: 'X', l1: 'o' }, { ...ebony, quietPlies: 50 }),
  ]) {
    expect(position.status.kind).not.toBe('active');
    expect(await chooseMove(position, level)).toBeNull();
  }
});
it('weights promotion and material without ruling out weaker choices', async () => {
  for (const state of [promotion, branch]) {
    const moves = legalMoves(state);
    const good = (m: (typeof moves)[number]) =>
      state === promotion ? m.promotes : m.captures.length === 2;
    let hits = 0;
    for (let i = 0; i < 60; i++)
      if (good((await chooseMove(state, 'Easy', { random: () => (i + 0.5) / 60 }))!)) hits++;
    expect(hits).toBeGreaterThan((60 * moves.filter(good).length) / moves.length);
    expect(hits).toBeLessThan(60);
  }
});
it.each(levels)('%s finishes a forced win and handles a recapture', async (level) => {
  const win = fixtureState({ b5: 'X', e8: 'o' }, ebony);
  const options = { random: () => 0.5, now: () => 0 };
  expect(applyMove(win, (await chooseMove(win, level, options))!).status.kind).toBe('win');
  const trade = fixtureState({ d7: 'x', c6: 'o', a4: 'o', l9: 'x' }, ebony);
  const after = applyMove(trade, (await chooseMove(trade, level, options))!);
  const reply = await chooseMove(after, level, options);
  expect(reply?.captures).toHaveLength(1);
  expect(applyMove(after, reply!).captured).toEqual({ ivory: 1, ebony: 1 });
});
it('preserves Ivory AI across cold load, rename and restart and reads legacy computer saves', async () => {
  const map = new Map<string, string>();
  const disk = {
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      map.set(k, v);
    },
  };
  const db = createLibrary(disk);
  await db.load();
  db.start(defaults.names, 'Hard', 'ivory');
  const initial = db.snapshot().match!.engine;
  db.commit(initial, applyMove(initial, legalMoves(initial)[0]!));
  db.rename({ ivory: 'X', ebony: 'Nila' });
  await db.flush();
  const cold = createLibrary(disk);
  await cold.load();
  const restored = cold.snapshot().match!;
  expect(restored).toMatchObject({
    computerSide: 'ivory',
    names: { ivory: 'Computer', ebony: 'Nila' },
    engine: { turn: 'ebony' },
  });
  cold.commit(restored.engine, initial, true);
  expect(cold.snapshot().match).toMatchObject({ computerSide: 'ivory', engine: initial });
  const old = { ...restored, names: { ivory: 'Nila', ebony: 'Computer' } };
  delete old.computerSide;
  expect(decode(encode(old)).computerSide).toBe('ebony');
  expect(() => decode(encode({ ...old, computerSide: 'ivory' }))).toThrow();
});
it('cancels after expanding nodes and reports a bounded legal fallback', async () => {
  let checks = 0,
    paused = false;
  expect(
    await chooseMove(branch, 'Expert', {
      now: () => (checks > 5 ? 10 : 0),
      cancelled: () => {
        checks++;
        return paused;
      },
      pause: async () => {
        paused = true;
      },
    }),
  ).toBeNull();
  expect(checks).toBeGreaterThan(5);
  const report = jest.fn();
  expect(legalMoves(branch)).toContainEqual(
    await chooseMove(branch, 'Hard', { maxNodes: 1, report }),
  );
  expect(report).toHaveBeenCalledWith(1, 0, true);
});
