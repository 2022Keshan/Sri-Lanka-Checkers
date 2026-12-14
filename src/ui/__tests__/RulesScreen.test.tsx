import { fireEvent, render, screen } from '@testing-library/react-native';

import { RULE_SECTIONS, RulesScreen } from '../screens/RulesScreen';

describe('RulesScreen', () => {
  it('covers every approved rule area', async () => {
    await render(<RulesScreen />);

    for (const key of [
      'board',
      'movement',
      'captures',
      'kings',
      'promotion',
      'winning',
      'draws',
      'undo',
      'variant',
    ]) {
      expect(screen.getByTestId(`rules-section-${key}`)).toBeOnTheScreen();
    }

    expect(RULE_SECTIONS.map((section) => section.title)).toEqual(
      expect.arrayContaining([
        'Board and setup',
        'Ordinary movement',
        'Capturing',
        'Kings (Dama)',
        'Promotion',
        'Winning',
        'Draws',
      ]),
    );
  });

  it('states the rules that distinguish this variant', async () => {
    await render(<RulesScreen />);

    expect(screen.getByText(/12 × 12 squares/)).toBeOnTheScreen();
    expect(screen.getByText(/Capturing is compulsory/)).toBeOnTheScreen();
    expect(screen.getByText(/There is no longest-capture rule/)).toBeOnTheScreen();
    expect(screen.getByText(/may change direction after every jump/)).toBeOnTheScreen();
    expect(screen.getByText(/does not promote there/)).toBeOnTheScreen();
    expect(screen.getByText(/25 consecutive moves by each side/)).toBeOnTheScreen();
    expect(screen.getByText(/only kings remain/)).toBeOnTheScreen();
    expect(screen.getByText(/modern family variant/)).toBeOnTheScreen();
  });

  it('shows the approved rules version', async () => {
    await render(<RulesScreen />);

    expect(screen.getByText('Approved rules · v1.0.0')).toBeOnTheScreen();
  });

  it('returns to the game through the back control', async () => {
    const onBack = jest.fn();
    await render(<RulesScreen onBack={onBack} />);

    await fireEvent.press(screen.getByTestId('rules-back'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('disables back when no navigation is wired', async () => {
    await render(<RulesScreen />);

    expect(screen.getByTestId('rules-back')).toBeDisabled();
  });
});
