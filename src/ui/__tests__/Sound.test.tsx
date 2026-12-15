import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { createSounds, sounds, tapCues, withClick } from '../../audio/sounds';
import { createGameSession, tapSquare, type GameSession } from '@state/gameSession';
import { useGameSession } from '@state/useGameSession';
import { fixtureSession, squareIndex } from './gameFixtures';
import { GameScreen } from '../screens/GameScreen';
import HomeScreen from '../screens/HomeScreen';

function events(session: GameSession, ...steps: number[][]) {
  return steps.map(([r = 0, c = 0]) => {
    const before = session;
    session = tapSquare(before, squareIndex(r, c));
    return tapCues(before, session);
  });
}
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  if (!sounds.isEnabled()) sounds.toggle();
});
it('sounds only confirmed selections, moves and invalid feedback', () => {
  expect(events(createGameSession(), [7, 1], [6, 2], [6, 2])).toEqual([
    ['select'],
    ['move'],
    ['illegal'],
  ]);
});
it('separates a single capture from the win', () => {
  expect(events(fixtureSession({ b5: 'o', c6: 'x' }), [7, 1], [5, 3])).toEqual([
    ['select'],
    ['capture', 'victory'],
  ]);
});
it('plays one knock per jump including the last', () => {
  expect(events(fixtureSession({ b5: 'o', c6: 'x', e8: 'x' }), [7, 1], [5, 3], [3, 5])).toEqual([
    ['select'],
    ['jump'],
    ['jump', 'victory'],
  ]);
});
it('announces promotion then the king-only draw', () => {
  expect(events(fixtureSession({ b11: 'o', a8: 'X' }), [1, 1], [0, 0])).toEqual([
    ['select'],
    ['move', 'promotion', 'draw'],
  ]);
});
it('does not replay taps after rerenders or undo', async () => {
  const play = jest.spyOn(sounds, 'play');
  const hook = await renderHook(() => useGameSession());
  await act(() => {
    hook.result.current.tapSquare(squareIndex(7, 1));
    hook.result.current.tapSquare(squareIndex(6, 2));
  });
  await hook.rerender(undefined);
  await act(() => hook.result.current.undo());
  expect(play.mock.calls).toEqual([['select'], ['move']]);
});
function voice() {
  return { play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(async () => {}), remove: jest.fn() };
}
it('cancels queued and pending effects on mute and releases every voice', async () => {
  jest.useFakeTimers();
  const service = createSounds(),
    v = voice();
  const dispose = service.preload(() => v);
  service.play('capture', 'victory');
  service.toggle();
  service.play('move');
  await jest.runAllTimersAsync();
  expect(v.play).not.toHaveBeenCalled();
  service.toggle();
  await Promise.resolve();
  expect(v.play).toHaveBeenCalledTimes(1);
  dispose();
  expect(v.remove).toHaveBeenCalledTimes(9);
});
it('handles failed loading, seeking and playback without blocking controls', async () => {
  const service = createSounds(),
    v = voice();
  service.preload((cue) => {
    if (cue === 'illegal') throw Error();
    return v;
  });
  v.seekTo.mockRejectedValueOnce(Error());
  service.play('move');
  await Promise.resolve();
  v.play.mockImplementation(() => {
    throw Error();
  });
  service.play('select');
  await Promise.resolve();
  service.play('illegal');
  expect(v.play).toHaveBeenCalledTimes(1);
  const action = jest.fn();
  withClick(action)?.();
  expect(action).toHaveBeenCalledTimes(1);
});
it('keeps the speaker state across game screens', async () => {
  const first = await render(<GameScreen session={createGameSession()} />);
  expect(screen.getByTestId('speaker-on')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Mute sound'));
  await first.unmount();
  await render(<GameScreen session={createGameSession()} />);
  expect(screen.getByTestId('speaker-off')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Enable sound'));
  expect(sounds.isEnabled()).toBe(true);
}, 30000);
it('opens Rules from Home with button feedback', async () => {
  const play = jest.spyOn(sounds, 'play'),
    open = jest.fn();
  await render(<HomeScreen onOpenRules={open} />);
  await fireEvent.press(screen.getByLabelText('How to Play'));
  expect(open).toHaveBeenCalledTimes(1);
  expect(play).toHaveBeenCalledWith('button');
});

it('plays queued celebration once and drops superseded seeks', async () => {
  jest.useFakeTimers();
  const service = createSounds();
  const v = voice();
  const dispose = service.preload(() => v);
  service.play('select');
  service.play('capture', 'victory');
  await Promise.resolve();
  expect(v.play).toHaveBeenCalledTimes(1);
  await jest.runAllTimersAsync();
  expect(v.play).toHaveBeenCalledTimes(2);
  dispose();
});
