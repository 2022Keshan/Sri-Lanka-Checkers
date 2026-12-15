import { act, render, renderHook, screen, fireEvent } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { legalMoves, type Move } from '@core/index';
import { useComputerTurn } from '@state/useComputerTurn';
import { useGameSession } from '@state/useGameSession';
import { defaults } from '@state/settings';
import { ModesScreen } from '../screens/Preferences';
import { fixtureSession } from './gameFixtures';
import * as ai from '../../ai/computer';
import { sounds } from '../../audio/sounds';
import { buildGameView } from '../gameViewModel';
const chain = fixtureSession({ b5: 'x', c4: 'o', e2: 'o' }, { turn: 'ebony' });
const advance = async (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});
it.each([
  ['Ebony', 0.8, true],
  ['Random', 0.2, true],
  ['Random', 0.7, false],
] as const)('assigns %s on confirmation with roll %s', async (label, roll, opens) => {
  const start = jest.fn();
  await render(
    <ModesScreen
      initial={{ ...defaults.names, ivory: 'Nila' }}
      replace
      start={start}
      back={jest.fn()}
    />,
  );
  for (const key of ['Player vs Computer', label, 'Start Game'])
    await fireEvent.press(screen.getByLabelText(key));
  expect(start).not.toHaveBeenCalled();
  jest.spyOn(Math, 'random').mockReturnValue(roll);
  await fireEvent.press(screen.getByLabelText('Start New Game'));
  if (opens)
    expect(start).toHaveBeenCalledWith({ ivory: 'Computer', ebony: 'Nila' }, 'Medium', 'ivory');
  else expect(start).toHaveBeenCalledWith({ ivory: 'Nila', ebony: 'Computer' }, 'Medium');
});
it('opens once as Ivory, guards undo and opens again after restart', async () => {
  jest.useFakeTimers();
  const sub = jest.spyOn(AppState, 'addEventListener');
  const commit = jest.fn();
  const h = await renderHook(() => {
    const c = useGameSession(undefined, commit, 'Easy', 'ivory');
    useComputerTurn(c.session.engineState, 'Easy', true, c.reply, 'ivory');
    return c;
  });
  for (let i = 0; i < 2; i++) {
    if (i) await act(() => h.result.current.restart());
    const first = legalMoves(h.result.current.session.engineState)[0]!;
    await act(() => h.result.current.tapSquare(first.from));
    expect(h.result.current.session.selected).toBeNull();
    const change = sub.mock.calls.at(-1)![1];
    change('active');
    change('active');
    await advance(400);
    const opened = h.result.current.session.engineState;
    expect(opened.turn).toBe('ebony');
    await act(() => h.result.current.undo());
    expect(h.result.current.session.engineState).toBe(opened);
    const human = legalMoves(opened)[0]!;
    await act(() => {
      h.result.current.tapSquare(human.from);
      h.result.current.tapSquare(human.path[0]!);
    });
    expect(h.result.current.session.engineState.turn).toBe('ivory');
    await act(() => h.result.current.undo());
    expect(h.result.current.session.engineState).toEqual(opened);
  }
});
it('paints successive frames, cancels on blur and commits once after resuming', async () => {
  jest.useFakeTimers();
  const sub = jest.spyOn(AppState, 'addEventListener'),
    play = jest.spyOn(sounds, 'play'),
    commit = jest.fn();
  const h = await renderHook(
    (active: boolean) => {
      const c = useGameSession(chain, commit, 'Medium');
      const f = useComputerTurn(c.session.engineState, 'Medium', active, c.reply);
      return { f, c };
    },
    { initialProps: true },
  );
  const m = legalMoves(chain.engineState)[0]!;
  for (let i = 0; i < 2; i++) {
    if (i) await h.rerender(true);
    sub.mock.calls.at(-1)![1]('active');
    for (const step of [0, 1]) {
      await advance(step ? 280 : 350);
      const f = h.result.current.f!;
      expect(f.step).toBe(step);
      const view = buildGameView(
        {
          ...chain,
          selected: f.move.from,
          chainFrom: f.move.from,
          pendingPath: f.move.path.slice(0, f.step),
        },
        true,
      );
      expect(view.highlights[step ? m.path[0]! : m.from]).toBe(step ? 'capture-chain' : 'selected');
      expect(commit).not.toHaveBeenCalled();
    }
    if (!i) {
      await h.rerender(false);
      expect(h.result.current.f).toBeNull();
      await advance(500);
      play.mockClear();
    }
  }
  await advance(280);
  expect(play.mock.calls).toEqual([['jump'], ['jump', 'promotion', 'victory']]);
  expect(commit).toHaveBeenCalledTimes(1);
  expect(h.result.current.c.session.engineState.ply).toBe(1);
});
it.each(['undo', 'restart', 'background', 'navigate'])(
  'invalidates in-flight search on %s',
  async (action) => {
    jest.useFakeTimers();
    const sub = jest.spyOn(AppState, 'addEventListener');
    let resolve!: (m: Move) => void;
    const search = jest.spyOn(ai, 'chooseMove').mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const h = await renderHook(
      (visible: boolean) => {
        const c = useGameSession(undefined, undefined, 'Expert');
        useComputerTurn(c.session.engineState, 'Expert', visible, c.reply);
        return c;
      },
      { initialProps: true },
    );
    const m = legalMoves(h.result.current.session.engineState)[0]!;
    await act(() => {
      h.result.current.tapSquare(m.from);
      h.result.current.tapSquare(m.path[0]!);
    });
    const change = sub.mock.calls.at(-1)![1];
    change('active');
    await advance(350);
    const stale = legalMoves(h.result.current.session.engineState)[0]!;
    const cancelled = search.mock.calls[0]![2]!.cancelled!;
    expect(cancelled()).toBe(false);
    if (action === 'navigate') await h.rerender(false);
    else if (action === 'background') await act(() => change('background'));
    else
      await act(() => (action === 'undo' ? h.result.current.undo() : h.result.current.restart()));
    expect(cancelled()).toBe(true);
    const before = h.result.current.session;
    await act(async () => resolve(stale));
    expect(h.result.current.session).toBe(before);
  },
);
it('recovers a legal move after search failure and skips a finished position', async () => {
  jest.useFakeTimers();
  const sub = jest.spyOn(AppState, 'addEventListener'),
    reply = jest.fn();
  const choose = jest.spyOn(ai, 'chooseMove').mockRejectedValue(Error('interrupted'));
  const h = await renderHook(
    (p: typeof chain) => useComputerTurn(p.engineState, 'Hard', true, reply),
    { initialProps: chain },
  );
  sub.mock.calls.at(-1)![1]('active');
  await advance(1000);
  expect(reply.mock.calls[0][1]).toEqual(legalMoves(chain.engineState)[0]);
  await h.rerender(fixtureSession({ a12: 'x', b11: 'o', c10: 'o' }, { turn: 'ebony' }));
  await advance(1000);
  expect(choose).toHaveBeenCalledTimes(1);
});
