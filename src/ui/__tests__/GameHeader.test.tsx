import { fireEvent, render, screen } from '@testing-library/react-native';

import { GameHeader } from '../components/GameHeader';

describe('GameHeader', () => {
  it('shows the complete application branding', async () => {
    await render(<GameHeader />);

    expect(screen.getByText('SRI LANKA')).toBeOnTheScreen();
    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sri Lanka Checkers')).toBeOnTheScreen();
  });

  it('keeps branding on one line so it cannot wrap and clip', async () => {
    await render(<GameHeader />);

    for (const text of ['SRI LANKA', 'Checkers']) {
      expect(screen.getByText(text).props.numberOfLines).toBe(1);
    }
  });

  it('disables back and rules when no handlers are wired', async () => {
    await render(<GameHeader />);

    expect(screen.getByTestId('header-back')).toBeDisabled();
    expect(screen.getByTestId('header-rules')).toBeDisabled();
  });

  it('calls the navigation handlers when they are supplied', async () => {
    const onBack = jest.fn();
    const onOpenRules = jest.fn();
    await render(<GameHeader onBack={onBack} onOpenRules={onOpenRules} />);

    fireEvent.press(screen.getByTestId('header-back'));
    fireEvent.press(screen.getByTestId('header-rules'));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onOpenRules).toHaveBeenCalledTimes(1);
  });
});
