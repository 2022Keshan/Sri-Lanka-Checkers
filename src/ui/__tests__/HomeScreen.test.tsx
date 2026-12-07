import { render, screen } from '@testing-library/react-native';

import HomeScreen, { RULES_STATUS_LABEL } from '../screens/HomeScreen';

describe('HomeScreen', () => {
  it('renders the project identity', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByText('12 x 12 - offline two-player')).toBeOnTheScreen();
  });

  it('states that rules are not approved yet', async () => {
    await render(<HomeScreen />);

    expect(screen.getByText(RULES_STATUS_LABEL)).toBeOnTheScreen();
  });

  it('keeps New Game disabled while rules are pending', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: 'New Game' })).toBeDisabled();
  });
});
