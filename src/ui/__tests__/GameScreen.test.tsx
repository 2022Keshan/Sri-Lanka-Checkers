import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DEFAULT_RULES, createInitialState } from '@core/index';

import { GameScreen } from '../screens/GameScreen';

const state = createInitialState(DEFAULT_RULES);

describe('GameScreen', () => {
  it('renders the branded header, prototype marker and board summary', async () => {
    await render(<GameScreen state={state} />);

    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByText('Visual prototype · R2 wooden theme')).toBeOnTheScreen();
    expect(screen.getByTestId('board-summary')).toHaveTextContent(
      '12 × 12 board · 30 ivory · 30 ebony',
    );
  });

  it('shows both player panels with engine-derived material', async () => {
    await render(<GameScreen state={state} />);

    expect(screen.getByTestId('player-panel-ebony')).toBeOnTheScreen();
    expect(screen.getByTestId('player-panel-ivory')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move'),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Ebony, 30 pieces remaining, 0 captured, waiting'),
    ).toBeOnTheScreen();
  });

  it('renders the full 12 x 12 board from the engine state', async () => {
    await render(<GameScreen state={state} />);

    const board = within(screen.getByTestId('game-board'));
    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(30);
    expect(screen.getByLabelText(/12 by 12 checkers board/)).toBeOnTheScreen();
  });

  it('keeps the gameplay controls disabled and says so', async () => {
    await render(<GameScreen state={state} />);

    expect(screen.getByTestId('control-undo')).toBeDisabled();
    expect(screen.getByTestId('control-restart')).toBeDisabled();
    expect(screen.getByTestId('control-rules')).toBeDisabled();
    expect(screen.getByTestId('control-menu')).toBeDisabled();
    expect(screen.getByText(/visual prototype/)).toBeOnTheScreen();
  });

  it('enables navigation controls when the route supplies handlers', async () => {
    const onBack = jest.fn();
    const onOpenRules = jest.fn();
    await render(<GameScreen state={state} onBack={onBack} onOpenRules={onOpenRules} />);

    fireEvent.press(screen.getByTestId('control-menu'));
    fireEvent.press(screen.getByTestId('control-rules'));
    fireEvent.press(screen.getByTestId('header-back'));
    fireEvent.press(screen.getByTestId('header-rules'));

    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onOpenRules).toHaveBeenCalledTimes(2);
  });
});
