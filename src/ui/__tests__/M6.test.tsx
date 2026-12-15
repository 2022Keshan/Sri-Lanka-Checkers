import { BackHandler } from 'react-native';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { defaults } from '@state/settings';
import { createLibrary, unfinished } from '@state/persistence';
import { useGameSession } from '@state/useGameSession';
import { createGameSession } from '@state/gameSession';
import { squareIndex } from './gameFixtures';
import { ModesScreen, SettingsScreen } from '../screens/Preferences';
import HomeScreen from '../screens/HomeScreen';
import { GameScreen } from '../screens/GameScreen';
import { useNavigationGuard } from '../useNavigationGuard';

jest.mock('expo-router', () => ({ useFocusEffect: jest.requireActual('react').useEffect }));
jest.setTimeout(30000);
const press = async (label: string) => {
  await fireEvent.press(screen.getByLabelText(label));
};
it('offers Continue only when wired and routes home actions separately', async () => {
  const resume = jest.fn(),
    setup = jest.fn(),
    settings = jest.fn();
  const view = await render(<HomeScreen onNewGame={setup} onSettings={settings} />);
  expect(screen.queryByText('Continue Game')).toBeNull();
  await press('New Game');
  await press('Settings');
  await view.rerender(<HomeScreen onContinue={resume} />);
  await press('Continue Game');
  for (const action of [resume, setup, settings]) expect(action).toHaveBeenCalledTimes(1);
});
it('locks repeated navigation before a transition finishes', async () => {
  const hook = await renderHook(() => useNavigationGuard());
  const run = jest.fn();
  hook.result.current(run)();
  hook.result.current(run)();
  expect(run).toHaveBeenCalledTimes(1);
});
it('offers local and computer setup with online unavailable', async () => {
  const start = jest.fn();
  await render(
    <ModesScreen initial={defaults.names} replace={false} start={start} back={jest.fn()} />,
  );
  expect(screen.getByText('Local Multiplayer')).toBeOnTheScreen();
  expect(screen.getByLabelText('Player vs Computer')).toBeEnabled();
  expect(screen.queryByText(/Online Multiplayer|Coming Soon/i)).toBeNull();
  expect(screen.queryByLabelText(/Online Multiplayer/i)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Player Ivory'), '  Mal  ');
  await fireEvent.changeText(screen.getByLabelText('Player Ebony'), ' ');
  await press('Start Game');
  expect(start).toHaveBeenCalledWith({ ivory: 'Mal', ebony: 'Ebony' });
});
it('preserves the match on cancel and replaces only on confirmation', async () => {
  const db = createLibrary({ getItem: async () => null, setItem: async () => {} });
  await db.load();
  db.start(defaults.names);
  const old = db.snapshot().match;
  await render(
    <ModesScreen
      initial={defaults.names}
      replace={unfinished(old)}
      start={db.start}
      back={jest.fn()}
    />,
  );
  await press('Start Game');
  await press('Cancel');
  expect(db.snapshot().match).toBe(old);
  await press('Start Game');
  await press('Start New Game');
  expect(db.snapshot().match).not.toBe(old);
});
it('separates default names from current players and confirms reset', async () => {
  const configure = jest.fn(),
    rename = jest.fn(),
    rules = jest.fn();
  await render(
    <SettingsScreen
      settings={{ ...defaults, sound: false }}
      current={defaults.names}
      version="0.1.0"
      configure={configure}
      rename={rename}
      error=""
      rules={rules}
      back={jest.fn()}
    />,
  );
  await fireEvent.changeText(screen.getByLabelText('Future game names Ivory'), 'Maya');
  await press('Apply future game names');
  expect(configure).toHaveBeenCalledWith({
    ...defaults,
    sound: false,
    names: { ivory: 'Maya', ebony: 'Ebony' },
  });
  expect(rename).not.toHaveBeenCalled();
  await press('Apply current match names');
  expect(rename).toHaveBeenCalledTimes(1);
  await press('Reset to Defaults');
  await press('Cancel');
  expect(configure).toHaveBeenCalledTimes(1);
  await press('Reset to Defaults');
  await press('Reset');
  expect(configure).toHaveBeenLastCalledWith(defaults);
  await press('How to Play');
  expect(rules).toHaveBeenCalledTimes(1);
  await fireEvent(screen.getByLabelText('Sound effects'), 'valueChange', true);
  expect(configure).toHaveBeenLastCalledWith(defaults);
});
it('saves a committed turn on Menu and restores the same position with undo', async () => {
  let raw: string | null = null;
  const disk = {
    getItem: async (k: string) => (k === 'sl.match' ? raw : null),
    setItem: async (k: string, v: string) => {
      raw = v;
    },
  };
  const db = createLibrary(disk);
  await db.load();
  db.start({ ivory: 'Mal', ebony: 'Ravi' });
  const start = db.snapshot().match!;
  const hook = await renderHook(() => useGameSession(createGameSession(start.engine), db.commit));
  await act(() => {
    hook.result.current.tapSquare(squareIndex(7, 1));
    hook.result.current.tapSquare(squareIndex(6, 2));
  });
  const back = jest.fn();
  await render(
    <GameScreen names={start.names} session={hook.result.current.session} onBack={back} />,
  );
  expect(screen.getByLabelText(/Ivory .*Mal, 30 pieces/)).toBeOnTheScreen();
  await press('Menu');
  await press('Leave');
  expect(back).toHaveBeenCalledTimes(1);
  await db.flush();
  const cold = createLibrary(disk);
  await cold.load();
  expect(cold.snapshot().match).toEqual(db.snapshot().match);
  expect(cold.snapshot().match!.engine.turn).toBe('ebony');
  await act(() => hook.result.current.undo());
  expect(db.snapshot().match!.engine).toEqual(start.engine);
  await act(() => hook.result.current.restart());
  expect(db.snapshot().match!.engine.ply).toBe(0);
});
it('only handles Android Back while the match is focused and supports cancellation', async () => {
  const listener = jest.spyOn(BackHandler, 'addEventListener');
  try {
    const back = jest.fn();
    const hook = await renderHook(() => useGameSession());
    await act(() => {
      hook.result.current.tapSquare(squareIndex(7, 1));
      hook.result.current.tapSquare(squareIndex(6, 2));
    });
    const session = hook.result.current.session;
    const screenView = await render(<GameScreen focused session={session} onBack={back} />);
    const handler = listener.mock.calls.at(-1)![1];
    await act(() => {
      expect(handler({ type: 'hardwareBackPress', timeStamp: Date.now() })).toBe(true);
    });
    expect(screen.getByText(/Your completed turns will be saved/)).toBeOnTheScreen();
    await press('Cancel');
    expect(back).not.toHaveBeenCalled();
    const count = listener.mock.calls.length;
    await screenView.rerender(<GameScreen session={session} onBack={back} focused={false} />);
    expect(listener.mock.calls.length).toBe(count);
  } finally {
    listener.mockRestore();
  }
});
