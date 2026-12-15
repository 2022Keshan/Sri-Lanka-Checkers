import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { legalMoves } from '@core/index';
import { useGameSession } from '@state/useGameSession';
import { useComputerTurn } from '@state/useComputerTurn';
import { defaults } from '@state/settings';
import { levels } from '../../ai/computer';
import { sounds } from '../../audio/sounds';
import { ModesScreen } from '../screens/Preferences';
import { GameScreen } from '../screens/GameScreen';
import { fixtureSession, squareIndex } from './gameFixtures';
jest.setTimeout(30000);
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});
const press = async (label: string) => fireEvent.press(screen.getByLabelText(label));
const forced = fixtureSession({ b5: 'x', c4: 'o', e2: 'o' }, { turn: 'ebony' });
it.each(levels)('starts %s offline after replacement confirmation', async (level) => {
  const start = jest.fn();
  await render(<ModesScreen initial={defaults.names} replace start={start} back={jest.fn()} />);
  await press('Player vs Computer');
  expect(screen.queryByLabelText('Player Ebony')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Player Ivory'), ' Nila ');
  await press(level);
  expect(screen.getByLabelText(level).props.accessibilityState.checked).toBe(true);
  await press('Start Game');
  await press('Cancel');
  expect(start).not.toHaveBeenCalled();
  await press('Start Game');
  await press('Start New Game');
  expect(start).toHaveBeenCalledWith({ ivory: 'Nila', ebony: 'Computer' }, level);
});
it('keeps local names after switching modes', async () => {
  const start = jest.fn();
  await render(
    <ModesScreen initial={defaults.names} replace={false} start={start} back={jest.fn()} />,
  );
  await fireEvent.changeText(screen.getByLabelText('Player Ebony'), 'Ravi');
  await press('Player vs Computer');
  await press('Local Multiplayer');
  await press('Start Game');
  expect(start).toHaveBeenCalledWith({ ivory: 'Ivory', ebony: 'Ravi' });
});
it('blocks human taps, commits one computer chain and plays the matching effects', async () => {
  const commit = jest.fn(),
    play = jest.spyOn(sounds, 'play');
  const hook = await renderHook(() => useGameSession(forced, commit, 'Medium'));
  const initial = forced.engineState,
    move = legalMoves(initial)[0]!;
  await act(() => hook.result.current.tapSquare(move.from));
  expect(hook.result.current.session.selected).toBeNull();
  await act(() => {
    hook.result.current.reply(initial, move);
    hook.result.current.reply(initial, move);
  });
  expect(commit).toHaveBeenCalledTimes(1);
  expect(play).toHaveBeenCalledWith('jump', 'jump', 'promotion', 'victory');
  expect(hook.result.current.session.engineState.status.kind).toBe('win');
});
it('undo restores the human decision both before and after a reply', async () => {
  const hook = await renderHook(() => useGameSession(undefined, undefined, 'Hard'));
  const initial = hook.result.current.session.engineState;
  for (const reply of [false, true]) {
    await act(() => {
      hook.result.current.tapSquare(squareIndex(7, 1));
      hook.result.current.tapSquare(squareIndex(6, 2));
    });
    const state = hook.result.current.session.engineState;
    expect(state.turn).toBe('ebony');
    const move = legalMoves(state)[0]!;
    if (reply) await act(() => hook.result.current.reply(state, move));
    await act(() => hook.result.current.undo());
    await act(() => hook.result.current.reply(state, move));
    expect(hook.result.current.session.engineState).toEqual(initial);
  }
});
it('ignores stale replies after restart and in local matches', async () => {
  const state = forced.engineState,
    move = legalMoves(state)[0]!;
  const local = await renderHook(() => useGameSession(forced));
  await act(() => local.result.current.reply(state, move));
  expect(local.result.current.session).toBe(forced);
  const hook = await renderHook(() => useGameSession(forced, undefined, 'Hard'));
  await act(() => {
    hook.result.current.restart();
    hook.result.current.reply(state, move);
  });
  expect(hook.result.current.session.engineState.turn).toBe('ivory');
});
it('pauses off screen and in background, then plays a restored turn only once', async () => {
  jest.useFakeTimers();
  const sub = jest.spyOn(AppState, 'addEventListener');
  const reply = jest.fn();
  const hook = await renderHook(
    (visible: boolean) => useComputerTurn(forced.engineState, 'Expert', visible, reply),
    { initialProps: true },
  );
  const change = sub.mock.calls.at(-1)![1];
  change('background');
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).not.toHaveBeenCalled();
  change('active');
  await hook.rerender(false);
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).not.toHaveBeenCalled();
  await hook.rerender(true);
  sub.mock.calls.at(-1)![1]('active');
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).toHaveBeenCalledTimes(1);
  sub.mock.calls.at(-1)![1]('active');
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).toHaveBeenCalledTimes(1);
});
it('shows thinking, locks the board and pauses for restart confirmation', async () => {
  jest.useFakeTimers();
  const subscription = jest.spyOn(AppState, 'addEventListener');
  const reply = jest.fn(),
    tap = jest.fn();
  await render(
    <GameScreen
      session={forced}
      difficulty="Easy"
      focused
      onReply={reply}
      onTapSquare={tap}
      onRestart={jest.fn()}
    />,
  );
  expect(screen.getByText(/Computer is thinking/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('square-b5'));
  expect(tap).not.toHaveBeenCalled();
  subscription.mock.calls.at(-1)![1]('active');
  const count = subscription.mock.calls.length;
  await press('Restart');
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).not.toHaveBeenCalled();
  await press('Cancel');
  expect(subscription.mock.calls.length).toBeGreaterThan(count);
  subscription.mock.calls.at(-1)![1]('active');
  await jest.advanceTimersByTimeAsync(1000);
  expect(reply).toHaveBeenCalledTimes(1);
});
