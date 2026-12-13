import { render, screen } from '@testing-library/react-native';

import { PlayerPanel } from '../components/PlayerPanel';

describe('PlayerPanel', () => {
  it('shows the side name, material count and active turn', async () => {
    await render(
      <PlayerPanel color="ivory" piecesRemaining={30} captured={0} isActive />,
    );

    expect(screen.getByText('Ivory')).toBeOnTheScreen();
    expect(screen.getByText('30 pieces · 0 captured')).toBeOnTheScreen();
    expect(screen.getByText('To move')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move'),
    ).toBeOnTheScreen();
  });

  it('shows the waiting state for the inactive side', async () => {
    await render(
      <PlayerPanel color="ebony" piecesRemaining={24} captured={6} isActive={false} />,
    );

    expect(screen.getByText('Ebony')).toBeOnTheScreen();
    expect(screen.getByText('24 pieces · 6 captured')).toBeOnTheScreen();
    expect(screen.getByText('Waiting')).toBeOnTheScreen();
  });

  it('accepts a custom display name', async () => {
    await render(
      <PlayerPanel
        color="ebony"
        name="Player two"
        piecesRemaining={30}
        captured={0}
        isActive={false}
      />,
    );

    expect(screen.getByText('Player two')).toBeOnTheScreen();
  });
});
