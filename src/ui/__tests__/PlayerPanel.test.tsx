import { render, screen } from '@testing-library/react-native';

import { layout } from '@theme/index';

import { PlayerPanel, TURN_LABEL } from '../components/PlayerPanel';

describe('PlayerPanel', () => {
  it('shows the side name, material count and active turn', async () => {
    await render(<PlayerPanel color="ivory" piecesRemaining={30} captured={0} isActive />);

    expect(screen.getByText('Ivory')).toBeOnTheScreen();
    expect(screen.getByText('30 pieces · 0 captured')).toBeOnTheScreen();
    expect(screen.getByText('YOUR TURN')).toBeOnTheScreen();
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
    expect(screen.getByText('WAITING')).toBeOnTheScreen();
  });

  it('uses the full status labels with no wrapping or truncation', async () => {
    await render(<PlayerPanel color="ebony" piecesRemaining={30} captured={0} isActive />);

    expect(TURN_LABEL).toEqual({ active: 'YOUR TURN', idle: 'WAITING' });

    for (const label of [TURN_LABEL.active, TURN_LABEL.idle]) {
      expect(label).not.toMatch(/…/);
    }

    const status = screen.getByText(TURN_LABEL.active);
    expect(status.props.numberOfLines).toBe(1);
    expect(status.props.maxFontSizeMultiplier).toBe(layout.maxFontScale);
  });

  it('keeps the name block shrinkable so the status pill never squeezes', async () => {
    await render(<PlayerPanel color="ivory" piecesRemaining={30} captured={0} isActive />);

    const name = screen.getByText('Ivory');
    expect(name.props.numberOfLines).toBe(1);
    expect(name.props.maxFontSizeMultiplier).toBe(layout.maxFontScale);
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
