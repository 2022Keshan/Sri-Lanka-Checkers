import { fireEvent, render, screen } from '@testing-library/react-native';

import { createGameSession } from '@state/gameSession';

import { computeBoardMetrics } from '../boardLayout';
import { GameScreen } from '../screens/GameScreen';

// The 144-cell board plus layout events can exceed Jest's 5 s default when the
// whole suite runs in parallel; the assertions themselves are unchanged.
jest.setTimeout(30_000);

/**
 * Board sizing lives in its own suite: the layout event needs a settled act
 * scope, which is clearer to guarantee in an isolated module.
 */
describe('GameScreen board sizing', () => {
  it('resizes the board when the slot reports its measured size', async () => {
    await render(<GameScreen session={createGameSession()} />);

    const slot = screen.getByTestId('board-slot');
    await fireEvent(slot, 'layout', {
      nativeEvent: { layout: { width: 400, height: 320 } },
    });

    const expected = computeBoardMetrics({
      availableWidth: 400,
      availableHeight: 400,
      boardSize: 12,
    });
    const board = screen.getByTestId('game-board');
    expect(board.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: expected.side, height: expected.side }),
      ]),
    );

    // A second measurement of the same size must not loop.
    await fireEvent(slot, 'layout', {
      nativeEvent: { layout: { width: 400, height: 320 } },
    });
    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
  });

  it('recomputes the board after the slot changes size', async () => {
    await render(<GameScreen session={createGameSession()} />);
    const slot = screen.getByTestId('board-slot');

    await fireEvent(slot, 'layout', {
      nativeEvent: { layout: { width: 640, height: 600 } },
    });
    const large = computeBoardMetrics({
      availableWidth: 640,
      availableHeight: 600,
      boardSize: 12,
    });
    expect(screen.getByTestId('game-board').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: large.side, height: large.side })]),
    );

    await fireEvent(slot, 'layout', {
      nativeEvent: { layout: { width: 320, height: 320 } },
    });
    const small = computeBoardMetrics({
      availableWidth: 320,
      availableHeight: 320,
      boardSize: 12,
    });
    expect(screen.getByTestId('game-board').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: small.side, height: small.side })]),
    );
    expect(small.side).toBeLessThan(large.side);
  });
});

it('expands the framed board without remapping taps on short screens', async () => {
  const tap = jest.fn();
  await render(<GameScreen session={createGameSession()} onTapSquare={tap} />);
  for (const width of [320, 360, 390, 412, 480, 768]) {
    await fireEvent(screen.getByTestId('board-slot'), 'layout', {
      nativeEvent: { layout: { width: width - 6, height: 150 } },
    });
    const side = Math.min(552, 12 * Math.floor((width - 14) / 12));
    expect(screen.getByTestId('game-board')).toHaveStyle({ width: side, height: side });
    expect(side + 8).toBeLessThanOrEqual(width);
    if (width < 600) expect(side + 8).toBeGreaterThan(12 * Math.floor((width - 48) / 12) + 16);
    await fireEvent.press(screen.getByTestId('square-f7'));
    expect(tap).toHaveBeenLastCalledWith(65);
  }
});
