import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_RULES, createInitialState } from '@core/index';

import { GameScreen } from '../screens/GameScreen';

/**
 * Board sizing lives in its own suite: the layout event needs a clean act scope,
 * which is clearer to guarantee in an isolated module.
 */
describe('GameScreen board sizing', () => {
  it('resizes the board when the slot reports its measured size', async () => {
    await render(<GameScreen state={createInitialState(DEFAULT_RULES)} />);

    const slot = screen.getByTestId('board-slot');
    await act(() => {
      fireEvent(slot, 'layout', { nativeEvent: { layout: { width: 400, height: 320 } } });
    });

    const board = screen.getByTestId('game-board');
    expect(board.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 312, height: 312 })]),
    );

    // A second measurement of the same size must not loop.
    await act(() => {
      fireEvent(slot, 'layout', { nativeEvent: { layout: { width: 400, height: 320 } } });
    });
    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
  });
});
