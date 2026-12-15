import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DEFAULT_RULES, createInitialState } from '@core/index';
import { createGameSession } from '@state/gameSession';

import { GameScreen } from '../screens/GameScreen';

const session = createGameSession(createInitialState(DEFAULT_RULES));

describe('GameScreen', () => {
  it('renders the branded header and the opening instruction', async () => {
    await render(<GameScreen session={session} />);

    expect(screen.getByText('Checkers')).toBeOnTheScreen();
    expect(screen.getByTestId('game-message')).toHaveTextContent('Ivory to move.');
  });

  it('removes every development-only element from gameplay', async () => {
    await render(<GameScreen session={session} />);

    expect(screen.queryByText(/prototype/i)).not.toBeOnTheScreen();
    expect(screen.queryByText('Piece set preview')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('piece-showcase')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('board-summary')).not.toBeOnTheScreen();
    expect(screen.queryByText(/R2 wooden theme/)).not.toBeOnTheScreen();
  });

  it('shows both player panels with engine-derived material', async () => {
    await render(<GameScreen session={session} />);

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
    await render(<GameScreen session={session} />);

    const board = within(screen.getByTestId('game-board'));
    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(30);
    expect(screen.getByLabelText(/12 by 12 checkers board/)).toBeOnTheScreen();
  });

  it('keeps Undo disabled before the first move and enables the other controls', async () => {
    await render(
      <GameScreen session={session} onUndo={jest.fn()} onRestart={jest.fn()} onBack={jest.fn()} />,
    );

    expect(screen.getByTestId('control-undo')).toBeDisabled();
    expect(screen.getByTestId('control-restart')).toBeEnabled();
    expect(screen.getByTestId('control-menu')).toBeEnabled();
    expect(screen.getByTestId('game-note')).toHaveTextContent(
      /Completed turns save automatically on this device/,
    );
  });

  it('opens the rules from both the control and the header', async () => {
    const onOpenRules = jest.fn();
    await render(<GameScreen session={session} onOpenRules={onOpenRules} />);

    await fireEvent.press(screen.getByTestId('control-rules'));
    await fireEvent.press(screen.getByTestId('header-rules'));

    expect(onOpenRules).toHaveBeenCalledTimes(2);
  });

  it('leaves immediately through the menu when no move has been played', async () => {
    const onBack = jest.fn();
    await render(<GameScreen session={session} onBack={onBack} />);

    await fireEvent.press(screen.getByTestId('control-menu'));

    expect(screen.queryByText('Leave match?')).not.toBeOnTheScreen();
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('asks before restarting and supports cancelling', async () => {
    const onRestart = jest.fn();
    await render(<GameScreen session={session} onRestart={onRestart} />);

    await fireEvent.press(screen.getByTestId('control-restart'));
    expect(screen.getByText('Restart match?')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('restart-dialog-cancel'));
    expect(onRestart).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('control-restart'));
    await fireEvent.press(screen.getByTestId('restart-dialog-confirm'));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it('shows the winner, the reason and both follow-up actions', async () => {
    const won = {
      ...createInitialState(DEFAULT_RULES),
      status: { kind: 'win', winner: 'ivory', reason: 'all-captured' } as const,
    };
    const onRestart = jest.fn();
    const onBack = jest.fn();
    await render(
      <GameScreen session={createGameSession(won)} onRestart={onRestart} onBack={onBack} />,
    );

    expect(screen.getByTestId('game-result')).toHaveTextContent(/Ivory wins/);
    expect(screen.getByText('Ebony has no pieces left.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('result-play-again'));
    await fireEvent.press(screen.getByTestId('result-menu'));

    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('reports a draw with its approved reason', async () => {
    const drawn = {
      ...createInitialState(DEFAULT_RULES),
      status: { kind: 'draw', reason: 'king-only' } as const,
    };
    await render(<GameScreen session={createGameSession(drawn)} />);

    expect(screen.getByTestId('game-result')).toHaveTextContent(/Draw/);
    expect(screen.getByText('Only kings remain on the board.')).toBeOnTheScreen();
  });
});
