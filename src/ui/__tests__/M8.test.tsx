import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Animated, Vibration } from 'react-native';
import { legalMoves, legalMovesFrom, type Move } from '@core/index';
import { selectableSquares, createGameSession, commitMove, tapSquare } from '@state/gameSession';
import { defaults, parseSettings } from '@state/settings';
import { createLibrary } from '@state/persistence';
import { useGameSession } from '@state/useGameSession';

import * as ai from '../../ai/computer';
import * as feedback from '../../audio/tactile';

import { fixtureSession } from './gameFixtures';
import { GameScreen } from '../screens/GameScreen';
import { SettingsScreen } from '../screens/Preferences';
import { GameBoard } from '../components/GameBoard';
import { buildGameView } from '../gameViewModel';
import { transition } from '../motion';
import { useEnvironment, useHint } from '../useAssistance';

jest.mock('@core/index', () => {
  const actual = jest.requireActual('@core/index');
  return {
    ...actual,
    legalMoves: jest.fn(actual.legalMoves),
    legalMovesFrom: jest.fn(actual.legalMovesFrom),
  };
});
const { tactile } = feedback;
jest.setTimeout(30000);
it('presents named local, computer and human endings and respects reduced motion', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const tree = await render(
    <GameScreen session={end} focused names={{ ivory: 'Maya', ebony: 'Nila' }} />,
  );
  expect(screen.getByText(/Nila wins/)).toBeOnTheScreen();
  expect(screen.getByTestId('win-shine')).toBeOnTheScreen();
  await tree.rerender(<GameScreen session={end} focused difficulty="Hard" />);
  expect(screen.getByText(/Try again/)).toBeOnTheScreen();
  expect(screen.queryByTestId('win-shine')).toBeNull();
  await tree.rerender(
    <GameScreen
      session={end}
      focused
      difficulty="Hard"
      computerSide="ivory"
      settings={{ ...defaults, reducedMotion: true }}
    />,
  );
  expect(screen.getByText(/You win/)).toBeOnTheScreen();
  expect(screen.queryByTestId('win-shine')).toBeNull();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});
const chain = fixtureSession({ b5: 'x', c4: 'o', e2: 'o' }, { turn: 'ebony' });
const forced = legalMoves(chain.engineState)[0]!;
const first = tapSquare(tapSquare(chain, forced.from), forced.path[0]!);
const end = tapSquare(first, forced.path[1]!);
const initial = createGameSession();
const ordinary = legalMoves(initial.engineState)[0]!;
const moved = commitMove(initial, ordinary);

it('generates all selectable origins in one engine pass', () => {
  const all = jest.mocked(legalMoves).mockClear();
  const from = jest.mocked(legalMovesFrom).mockClear();
  expect(selectableSquares(initial)).toHaveLength(6);
  expect(all).toHaveBeenCalledTimes(1);
  expect(from).not.toHaveBeenCalled();
});
it('shows the legal compulsory path without moving and clears on selection', async () => {
  const tap = jest.fn();
  const tree = await render(<GameScreen focused session={chain} onTapSquare={tap} />);
  expect(screen.getAllByTestId(/^control-icon-/)).toHaveLength(6);
  await fireEvent.press(screen.getByLabelText('Hint'));
  expect(await screen.findByText(/b5 → d3 → f1/)).toBeOnTheScreen();
  expect(screen.getByTestId('square-b5').props.accessibilityLabel).toContain('hint origin');
  expect(screen.getByTestId('square-f1').props.accessibilityLabel).toContain('hint step 2');
  expect(tap).not.toHaveBeenCalled();
  expect(chain.engineState.ply).toBe(0);
  await tree.rerender(<GameScreen focused session={first} />);
  expect(screen.queryByText(/Hint ·/)).toBeNull();
  expect(screen.getByLabelText('Hint')).toBeDisabled();
});
it('disables hints for settings, computer, blur and game over', async () => {
  const tree = await render(<GameScreen focused session={chain} difficulty="Hard" />);
  expect(screen.getByLabelText('Hint')).toBeDisabled();
  for (const props of [
    { session: chain, focused: false },
    { session: end, focused: true },
    { session: chain, focused: true, settings: { ...defaults, hints: false } },
  ]) {
    await tree.rerender(<GameScreen {...props} />);
    expect(screen.getByLabelText('Hint')).toBeDisabled();
  }
  await tree.rerender(
    <GameScreen focused session={chain} computerSide="ivory" difficulty="Easy" />,
  );
  expect(screen.getByLabelText('Hint')).toBeEnabled();
});
it('respects the legal landing list for flying kings', async () => {
  const king = fixtureSession({ b5: 'X', e8: 'o' }, { turn: 'ebony' });
  const h = await renderHook(() => useHint(king, true));
  await act(async () => {
    await h.result.current.request!();
  });
  expect(legalMoves(king.engineState)).toContainEqual(h.result.current.move);
  expect(h.result.current.move?.captures).toHaveLength(1);
});
it.each(['move', 'background'])('rejects a stale hint after %s', async (reason) => {
  let finish!: (m: Move) => void;
  const choose = jest.spyOn(ai, 'chooseMove').mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const h = await renderHook(
    (ready: boolean) =>
      useHint(ready || reason === 'background' ? initial : moved, ready || reason === 'move'),
    { initialProps: true },
  );
  await act(() => {
    void h.result.current.request!();
  });
  expect(h.result.current.busy).toBe(true);
  expect(h.result.current.request).toBeUndefined();
  await h.rerender(false);
  expect(choose.mock.calls[0]![2]!.cancelled!()).toBe(true);
  await act(async () => finish(ordinary));
  await h.rerender(true);
  expect(h.result.current.move).toBeUndefined();
});
it('recovers hint availability after search failure', async () => {
  jest.spyOn(ai, 'chooseMove').mockRejectedValue(Error('cancel'));
  const h = await renderHook(() => useHint(initial, true));
  await act(async () => {
    await h.result.current.request!();
  });
  expect(h.result.current.request).toBeDefined();
  expect(h.result.current.move).toBeUndefined();
});
it('follows platform motion and foreground changes', async () => {
  const app = jest.spyOn(AppState, 'addEventListener');
  const access = jest.spyOn(AccessibilityInfo, 'addEventListener');
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const h = await renderHook(() => useEnvironment());
  expect(h.result.current.reduced).toBe(false);
  await act(() => {
    app.mock.calls.at(-1)![1]('background');
    access.mock.calls.at(-1)![1](true as never);
  });
  expect(h.result.current).toEqual({ foreground: false, reduced: true });
});
it('maps a move and ignores unchanged, reset and undo positions', () => {
  expect(transition(initial, moved)).toMatchObject({
    from: ordinary.from,
    to: ordinary.path[0],
    distance: 1,
    promotion: false,
  });
  expect(transition(initial, initial)).toBeNull();
  expect(transition(moved, initial)).toBeNull();
  expect(transition(initial, { ...moved, lastMove: null })).toBeNull();
});
it('keeps victims until the last landing, then promotes once', () => {
  expect(transition(chain, first)).toMatchObject({
    from: forced.from,
    to: forced.path[0],
    promotion: false,
    removed: [],
  });
  const last = transition(first, end)!;
  expect(last).toMatchObject({ from: forced.path[0], to: forced.path[1], promotion: true });
  expect(last.removed.map((p) => p.square).sort()).toEqual([...forced.captures].sort());
  expect(first.engineState).toBe(chain.engineState);
  expect(end.engineState.ply).toBe(1);
});
it('uses the actual long diagonal for a flying king', () => {
  const king = fixtureSession({ b5: 'X', e8: 'o' }, { turn: 'ebony' });
  const move = legalMoves(king.engineState)[0]!;
  expect(transition(king, commitMove(king, move))!.distance).toBeGreaterThan(3);
});
function board(session: typeof initial, enabled = true) {
  const view = buildGameView(session);
  return (
    <GameBoard
      board={view.board}
      geometry={view.geometry}
      cellSize={24}
      presentation={enabled ? session : undefined}
    />
  );
}
it('renders one travelling piece, cancels on undo and skips disabled motion', async () => {
  jest.useFakeTimers();
  const stop = jest.fn();
  jest.spyOn(Animated, 'timing').mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() });
  const tree = await render(board(initial));
  await tree.rerender(board(moved));
  expect(screen.getByTestId('moving-piece', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getAllByTestId('piece-ivory-man', { includeHiddenElements: true })).toHaveLength(
    30,
  );
  await tree.rerender(board(initial));
  expect(stop).toHaveBeenCalled();
  expect(screen.queryByTestId('moving-piece', { includeHiddenElements: true })).toBeNull();
  await tree.rerender(board(moved, false));
  expect(screen.queryByTestId('moving-piece', { includeHiddenElements: true })).toBeNull();
});
it('finishes promotion glow without changing the committed turn', async () => {
  jest.useFakeTimers();
  const tree = await render(board(first));
  await tree.rerender(board(end));
  expect(screen.getByTestId('promotion-glow', { includeHiddenElements: true })).toBeOnTheScreen();
  await act(async () => {
    await jest.advanceTimersByTimeAsync(600);
  });
  expect(screen.queryByTestId('moving-piece', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId('piece-ebony-king')).toBeOnTheScreen();
  expect(end.engineState.ply).toBe(1);
});
it('falls back to the final board on native animation failure', async () => {
  jest.spyOn(Animated, 'timing').mockReturnValue({
    start: () => {
      throw Error('driver');
    },
    stop: jest.fn(),
    reset: jest.fn(),
  });
  const tree = await render(board(initial));
  await tree.rerender(board(moved));
  expect(screen.queryByTestId('moving-piece', { includeHiddenElements: true })).toBeNull();
  expect(screen.getAllByTestId('piece-ivory-man', { includeHiddenElements: true })).toHaveLength(
    30,
  );
});
it('maps one pulse per event and safely skips unsupported feedback', () => {
  const pulse = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  for (const cue of [
    'select',
    'move',
    'capture',
    'jump',
    'illegal',
    'promotion',
    'victory',
    'draw',
  ] as const)
    tactile(true, [cue], 'android');
  tactile(true, ['jump', 'promotion', 'victory'], 'android');
  tactile(false, ['move'], 'android');
  tactile(true, ['capture'], 'ios');
  expect(pulse.mock.calls.map((c) => c[0])).toEqual([9, 9, 23, 23, 14, 38, 38, 38]);
  pulse.mockImplementation(() => {
    throw Error('unsupported');
  });
  expect(() => tactile(true, ['select'], 'android')).not.toThrow();
});
it('does not repeat vibration on render or duplicate reply', async () => {
  const pulse = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  const dispatch = jest.spyOn(feedback, 'tactile');
  const h = await renderHook(() => useGameSession(chain, undefined, 'Easy', 'ebony', true));
  await act(() => {
    h.result.current.reply(chain.engineState, forced);
    h.result.current.reply(chain.engineState, forced);
  });
  const count = pulse.mock.calls.length;
  await h.rerender(undefined);
  expect(pulse).toHaveBeenCalledTimes(count);
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(h.result.current.session.engineState.ply).toBe(1);
});
it('migrates old settings, saves all switches and resets without losing the match', async () => {
  expect(
    parseSettings(JSON.stringify({ version: 1, names: defaults.names, sound: false })),
  ).toEqual({ ...defaults, sound: false });
  const store = new Map<string, string>();
  const disk = {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      store.set(k, v);
    },
  };
  const db = createLibrary(disk);
  await db.load();
  db.start(defaults.names, 'Expert', 'ivory');
  const prefs = {
    ...defaults,
    haptics: true,
    hints: false,
    animations: false,
    reducedMotion: true,
  };
  db.configure(prefs);
  await db.flush();
  const cold = createLibrary(disk);
  await cold.load();
  expect(cold.snapshot().settings).toEqual(prefs);
  cold.configure(defaults);
  await cold.flush();
  expect(cold.snapshot().match).toEqual(db.snapshot().match);
  expect(cold.snapshot().settings).toEqual(defaults);
});
it('sends each switch independently to storage', async () => {
  const configure = jest.fn();
  await render(
    <SettingsScreen
      version="1"
      settings={defaults}
      current={null}
      configure={configure}
      error=""
      rename={jest.fn()}
      rules={jest.fn()}
      back={jest.fn()}
    />,
  );
  for (const [label, key] of [
    ['Move animations', 'animations'],
    ['Hints', 'hints'],
    ['Haptic feedback (Android)', 'haptics'],
    ['Reduced motion', 'reducedMotion'],
  ] as const) {
    await fireEvent(screen.getByLabelText(label), 'valueChange', !defaults[key]);
    expect(configure).toHaveBeenLastCalledWith({ ...defaults, [key]: !defaults[key] });
  }
});
