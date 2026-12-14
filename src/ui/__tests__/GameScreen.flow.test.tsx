import { fireEvent, render, screen } from '@testing-library/react-native';

import { useGameSession } from '@state/useGameSession';
import type { GameSession } from '@state/gameSession';

import { GameScreen } from '../screens/GameScreen';
import { fixtureSession, squareName } from './gameFixtures';
import { pressSquare } from './pressSquare';

function Harness({
  initial,
  onBack = jest.fn(),
}: {
  readonly initial?: GameSession;
  readonly onBack?: () => void;
}) {
  const { session, tapSquare, undo, restart } = useGameSession(initial);

  return (
    <GameScreen
      session={session}
      onTapSquare={tapSquare}
      onUndo={undo}
      onRestart={restart}
      onBack={onBack}
      onOpenRules={jest.fn()}
    />
  );
}

const B5 = squareName(7, 1);
const C6 = squareName(6, 2);

function label(name: string): string {
  return String(screen.getByTestId(`square-${name}`).props.accessibilityLabel);
}

function message(): string {
  return String(screen.getByTestId('game-message').props.children);
}

describe('gameplay flow', () => {
  it('opens a fresh match ready for ivory to move', async () => {
    await render(<Harness />);

    expect(message()).toBe('Ivory to move.');
    expect(screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ebony, 30 pieces remaining, 0 captured, waiting')).toBeOnTheScreen();
    expect(screen.getByTestId('control-undo')).toBeDisabled();
  });

  it('selects a piece and marks its legal destinations', async () => {
    await render(<Harness />);

    await pressSquare(B5);

    expect(label(B5)).toContain('selected');
    expect(label(C6)).toContain('legal destination');
  });

  it('moves by tapping a highlighted destination and updates the match', async () => {
    await render(<Harness />);

    await pressSquare(B5);
    await pressSquare(C6);

    expect(message()).toBe('Ebony to move.');
    expect(screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, waiting')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ebony, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
    expect(screen.getByTestId('control-undo')).toBeEnabled();
    expect(label(B5)).toContain('previous move origin');
    expect(label(C6)).toContain('previous move destination');
  });

  it('rejects an illegal destination without moving the piece', async () => {
    await render(<Harness />);

    await pressSquare(B5);
    await pressSquare(squareName(5, 3));

    expect(message()).toMatch(/not a legal destination/i);
    expect(screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
    expect(label(B5)).toContain('selected');
  });

  it('does not select an opponent piece', async () => {
    await render(<Harness />);

    await pressSquare(squareName(4, 0));

    expect(message()).toMatch(/ebony piece/i);
    expect(label(squareName(4, 0))).not.toContain('selected');
  });

  it('ignores a non-playable square', async () => {
    await render(<Harness />);

    await pressSquare(squareName(0, 1));

    expect(message()).toBe('Ivory to move.');
  });

  it('requires capture and highlights only capturing pieces', async () => {
    await render(<Harness initial={fixtureSession({ [B5]: 'o', [C6]: 'x' })} />);

    expect(message()).toMatch(/Capture required/);
    expect(label(B5)).toContain('compulsory capture');
    expect(label(squareName(6, 0))).not.toContain('legal destination');
  });

  it('walks a multi-capture chain with pending removals, then commits once', async () => {
    const landing = squareName(5, 3);
    const final = squareName(3, 5);
    await render(
      <Harness
        initial={fixtureSession({
          [B5]: 'o',
          [C6]: 'x',
          [squareName(4, 4)]: 'x',
        })}
      />,
    );

    await pressSquare(B5);
    await pressSquare(landing);

    expect(message()).toMatch(/continue the capture/i);
    expect(label(landing)).toContain('active capture chain');
    expect(label(C6)).toContain('awaiting removal');
    expect(label(final)).toContain('capture destination');

    await pressSquare(final);

    expect(label(final)).toContain('ivory man');
    expect(screen.getByLabelText('Ivory, 1 pieces remaining, 2 captured, waiting')).toBeOnTheScreen();
    expect(screen.getByTestId('game-result')).toHaveTextContent(/Ivory wins/);
  });

  it('supports a flying-king long capture', async () => {
    const king = squareName(9, 3);
    const target = squareName(7, 5);
    const landing = squareName(4, 8);
    await render(<Harness initial={fixtureSession({ [king]: 'O', [target]: 'x' })} />);

    await pressSquare(king);
    expect(label(landing)).toContain('capture destination');
    await pressSquare(landing);

    expect(screen.getByLabelText('Ivory, 1 pieces remaining, 1 captured, waiting')).toBeOnTheScreen();
    expect(label(landing)).toContain('ivory king');
  });

  it('promotes immediately and says so', async () => {
    const man = squareName(1, 1);
    const lastRow = squareName(0, 0);
    await render(<Harness initial={fixtureSession({ [man]: 'o', [squareName(4, 0)]: 'x' })} />);

    await pressSquare(man);
    await pressSquare(lastRow);

    expect(label(lastRow)).toContain('ivory king');
    expect(message()).toBe('Ivory promoted to Dama.');
    expect(screen.getByLabelText('Ebony, 1 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
  });

  it('undoes the last completed move and restores the counters', async () => {
    await render(<Harness initial={fixtureSession({ [B5]: 'o', [C6]: 'x' })} />);

    await pressSquare(B5);
    await pressSquare(squareName(5, 3));
    expect(screen.getByTestId('control-undo')).toBeEnabled();
    expect(label(C6)).toContain('empty');

    await fireEvent.press(screen.getByTestId('control-undo'));

    expect(label(C6)).toContain('ebony man');
    expect(screen.getByTestId('control-undo')).toBeDisabled();
    expect(message()).toBe('Move undone.');
  });

  it('confirms a restart and leaves the game untouched on cancel', async () => {
    await render(<Harness />);

    await pressSquare(B5);
    await pressSquare(C6);

    await fireEvent.press(screen.getByTestId('control-restart'));
    expect(screen.getByText('Restart match?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('restart-dialog-cancel'));
    expect(message()).toBe('Ebony to move.');

    await fireEvent.press(screen.getByTestId('control-restart'));
    await fireEvent.press(screen.getByTestId('restart-dialog-confirm'));

    expect(message()).toBe('Ivory to move.');
    expect(screen.getByTestId('control-undo')).toBeDisabled();
    expect(screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
  });

  it('asks before leaving a match and can cancel or confirm', async () => {
    const onBack = jest.fn();
    await render(<Harness onBack={onBack} />);

    await pressSquare(B5);
    await pressSquare(C6);

    await fireEvent.press(screen.getByTestId('control-menu'));
    expect(screen.getByText('Leave match?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('leave-dialog-cancel'));
    expect(onBack).not.toHaveBeenCalled();
    expect(message()).toBe('Ebony to move.');

    await fireEvent.press(screen.getByTestId('control-menu'));
    await fireEvent.press(screen.getByTestId('leave-dialog-confirm'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('blocks movement after the match ends and offers a fresh match', async () => {
    const king = squareName(9, 3);
    await render(
      <Harness initial={fixtureSession({ [king]: 'O', [squareName(4, 8)]: 'X' })} />,
    );

    expect(screen.getByTestId('game-result')).toHaveTextContent(/Draw/);
    expect(screen.queryByTestId('game-message')).not.toBeOnTheScreen();

    await pressSquare(king);
    expect(label(king)).not.toContain('selected');

    await fireEvent.press(screen.getByTestId('result-play-again'));

    expect(message()).toBe('Ivory to move.');
    expect(screen.getByLabelText('Ivory, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
  });

  it('applies a rapid repeated destination tap only once', async () => {
    await render(<Harness />);

    await pressSquare(B5);
    await pressSquare(C6);
    await pressSquare(C6);

    expect(screen.getByLabelText('Ebony, 30 pieces remaining, 0 captured, to move')).toBeOnTheScreen();
    expect(message()).toMatch(/ivory piece/i);
  });
});
