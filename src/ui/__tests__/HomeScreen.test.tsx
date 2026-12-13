import { fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen, { RULES_STATUS_LABEL } from '../screens/HomeScreen';

describe('HomeScreen', () => {
  it('renders the project identity', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByText('12 x 12 - offline two-player')).toBeOnTheScreen();
  });

  it('states that the approved rule set is in force', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText(RULES_STATUS_LABEL)).toBeOnTheScreen();
  });

  it('keeps New Game disabled until gameplay exists', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: 'New Game' })).toBeDisabled();
  });

  it('opens the M4.1 board prototype', async () => {
    const onOpenPrototype = jest.fn();
    await render(<HomeScreen onOpenPrototype={onOpenPrototype} />);

    const button = screen.getByRole('button', { name: 'Open board prototype' });
    fireEvent(button, 'pressIn');
    fireEvent.press(button);

    expect(onOpenPrototype).toHaveBeenCalledTimes(1);
  });

  it('disables the prototype entry when no navigation is wired', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: 'Open board prototype' })).toBeDisabled();
  });
});
