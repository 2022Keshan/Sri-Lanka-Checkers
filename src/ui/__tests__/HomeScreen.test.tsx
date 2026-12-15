import { fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen, { RULES_STATUS_LABEL } from '../screens/HomeScreen';

describe('HomeScreen', () => {
  it('renders the project identity', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByText('Traditional 12 × 12 · two players · offline')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sri Lanka Checkers')).toBeOnTheScreen();
  });

  it('states that the approved rule set is in force', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText(RULES_STATUS_LABEL)).toBeOnTheScreen();
  });

  it('starts a new game when navigation is wired', async () => {
    const onNewGame = jest.fn();
    await render(<HomeScreen onNewGame={onNewGame} />);

    const button = screen.getByRole('button', { name: 'New Game' });
    expect(button).toBeEnabled();
    await fireEvent.press(button);

    expect(onNewGame).toHaveBeenCalledTimes(1);
  });

  it('keeps New Game disabled when no navigation is wired', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: 'New Game' })).toBeDisabled();
  });

  it('has no development prototype entry points left', async () => {
    await render(<HomeScreen onNewGame={jest.fn()} />);

    expect(screen.queryByText(/prototype/i)).not.toBeOnTheScreen();
    expect(screen.queryByText(/Full gameplay/)).not.toBeOnTheScreen();
  });

  it('explains the offline two-player setup and keeps labels on one line', async () => {
    await render(<HomeScreen onNewGame={jest.fn()} />);

    expect(screen.getByText(/Two players share this device/)).toBeOnTheScreen();
    expect(screen.getByText(/save automatically/)).toBeOnTheScreen();

    for (const text of ['New Game', 'Checkers']) {
      expect(screen.getByText(text).props.numberOfLines).toBe(1);
    }
  });

  it('shows the current version', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText('v0.1.0 · wooden theme')).toBeOnTheScreen();
  });
});
