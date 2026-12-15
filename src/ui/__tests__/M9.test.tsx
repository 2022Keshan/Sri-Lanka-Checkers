import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { applyMove, legalMoves } from '@core/index';
import { defaults } from '@state/settings';
import { result, type Result } from '@state/history';
import { createLibrary } from '@state/persistence';
import { History, Statistics } from '../screens/History';
import HomeScreen from '../screens/HomeScreen';
import { fixtureState } from './gameFixtures';
import * as ai from '../../ai/computer';
const start = fixtureState({ b5: 'o', c6: 'x', e8: 'x' });
const engine = applyMove(start, legalMoves(start)[0]!);
const local = result({
  engine,
  id: 'local',
  mode: 'local',
  names: { ivory: 'Nila', ebony: 'Ravi' },
  created: 1,
  saved: 10,
  duration: 65000,
})!;
const hard: Result = {
  ...local,
  id: 'hard',
  mode: 'computer',
  difficulty: 'Hard',
  computer: 'ivory',
  names: { ivory: 'Computer', ebony: 'Mal' },
};
const props = {
  rows: [hard, local],
  error: '',
  settings: defaults,
  back: jest.fn(),
  remove: jest.fn(),
  clear: jest.fn(),
};
const press = async (name: string) => {
  await fireEvent.press(screen.getByText(name));
};
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  jest.clearAllMocks();
});
it('opens history and statistics independently from home', async () => {
  const history = jest.fn(),
    stats = jest.fn();
  await render(<HomeScreen onHistory={history} onStatistics={stats} />);
  await press('History');
  await press('Statistics');
  expect(history).toHaveBeenCalledTimes(1);
  expect(stats).toHaveBeenCalledTimes(1);
});
it('has a first game message and shows read errors', async () => {
  await render(<History {...props} rows={[]} error="Unavailable" />);
  expect(screen.getByText(/Finish your first/)).toBeOnTheScreen();
  expect(screen.getByText('Unavailable')).toBeOnTheScreen();
  await press('Back');
  expect(props.back).toHaveBeenCalled();
});
it('filters modes and levels and shows details', async () => {
  await render(<History {...props} />);
  await press('Hard');
  expect(screen.queryByText('Nila vs Ravi')).toBeNull();
  await press('Easy');
  expect(screen.getByText(/No matches/)).toBeOnTheScreen();
  await press('Player vs Computer');
  expect(screen.getByText('Computer vs Mal')).toBeOnTheScreen();
  await fireEvent.press(screen.getAllByText('Local Multiplayer')[0]!);
  await press('Nila vs Ravi');
  expect(screen.getByText(/All opposing/)).toBeOnTheScreen();
  expect(screen.getByText(/00:01:05/)).toBeOnTheScreen();
  expect(screen.getByText(/2 captured/)).toBeOnTheScreen();
  await press('Back');
  expect(screen.getByText('History')).toBeOnTheScreen();
});
it('requires separate confirmations and disables missing replay', async () => {
  await render(<History {...props} rows={[{ ...hard, replay: null, winner: null }]} />);
  await press('Clear history');
  await press('Cancel');
  expect(props.clear).not.toHaveBeenCalled();
  await press('Clear history');
  await press('Clear all');
  expect(props.clear).toHaveBeenCalledTimes(1);
  await press('Computer vs Mal');
  expect(screen.getByText(/Replay unavailable/)).toBeOnTheScreen();
  await press('Delete match');
  await press('Cancel');
  expect(props.remove).not.toHaveBeenCalled();
  await press('Delete match');
  await press('Delete');
  expect(props.remove).toHaveBeenCalledWith('hard');
});
it('separates local wins and per-level totals and recalculates after deletion', async () => {
  const view = await render(
    <Statistics
      {...props}
      rows={[hard, { ...hard, computer: 'ebony', difficulty: 'Medium' }, local]}
    />,
  );
  expect(screen.getByText(/50% wins/)).toBeOnTheScreen();
  expect(screen.getByText(/100% wins/)).toBeOnTheScreen();
  expect(screen.getByText(/Ivory wins 1/)).toBeOnTheScreen();
  await view.rerender(<Statistics {...props} rows={[]} error="Read error" />);
  expect(screen.getAllByText(/0% wins/)).toHaveLength(5);
});
it('steps through a read-only board without writes or computer turns', async () => {
  const choose = jest.spyOn(ai, 'chooseMove'),
    setItem = jest.fn(),
    db = createLibrary({ getItem: async () => null, setItem });
  await db.load();
  db.start(defaults.names, 'Medium');
  await db.flush();
  const saved = db.snapshot().match;
  setItem.mockClear();
  await render(<History {...props} clear={db.clear} remove={db.remove} />);
  await press('Computer vs Mal');
  await press('Replay');
  expect(screen.getByTestId('square-b5').props.accessibilityLabel).toMatch(/read only/);
  await press('Next');
  expect(screen.getByText(/Final position/)).toBeOnTheScreen();
  await press('Previous');
  expect(screen.getByText(/Ivory to move/)).toBeOnTheScreen();
  await press('Final');
  await press('First');
  await press('Exit replay');
  expect(screen.getByText('Match details')).toBeOnTheScreen();
  await db.flush();
  expect(db.snapshot().match).toBe(saved);
  expect(setItem).not.toHaveBeenCalled();
  expect(choose).not.toHaveBeenCalled();
});
it('pauses, plays, rewinds and cancels on exit', async () => {
  jest.useFakeTimers();
  const advance = async () =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(1400);
    });
  await render(<History {...props} />);
  await press('Nila vs Ravi');
  await press('Replay');
  await press('Play');
  await press('Pause');
  await advance();
  expect(screen.getByText(/Turn 0/)).toBeOnTheScreen();
  await press('Play');
  await advance();
  expect(screen.getByText(/Turn 1/)).toBeOnTheScreen();
  await press('Play');
  expect(screen.getByText(/Turn 0/)).toBeOnTheScreen();
  await press('Exit replay');
  await advance();
  expect(screen.queryByText(/Turn 1/)).toBeNull();
});
