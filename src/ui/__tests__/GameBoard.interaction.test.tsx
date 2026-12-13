import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { PIECE, createInitialBoard, DEFAULT_RULES } from '@core/index';

import { GameBoard } from '../components/GameBoard';
import { ENDGAME, boardWith, geometry } from './boardFixtures';
import { pressSquare } from './pressSquare';

/** Square-press contract: report data, change nothing, respect mode flags. */
describe('GameBoard square interaction', () => {
  it('reports the engine index of a pressed playable square', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await pressSquare('f7');
    await pressSquare('l1');

    expect(onSquarePress).toHaveBeenNthCalledWith(1, 65);
    expect(onSquarePress).toHaveBeenNthCalledWith(2, 143);
  });

  it('does not report taps on non-playable light squares', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await pressSquare('a1');
    await pressSquare('l12');

    expect(onSquarePress).not.toHaveBeenCalled();
  });

  it('does not report taps while the board is disabled', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
        disabled
      />,
    );

    await pressSquare('l1');

    expect(onSquarePress).not.toHaveBeenCalled();
  });

  it('does not report taps while the board is read-only', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
        readOnly
      />,
    );

    await pressSquare('l1');

    expect(onSquarePress).not.toHaveBeenCalled();
  });

  it('stays inert when no press handler is supplied', async () => {
    await render(
      <GameBoard board={createInitialBoard(DEFAULT_RULES)} geometry={geometry} cellSize={20} />,
    );

    expect(() => fireEvent.press(screen.getByTestId('square-l1'))).not.toThrow();
    expect(screen.getByLabelText('l1, dark square, ivory man')).toBeOnTheScreen();
  });

  it('reports correctly after the supplied board changes', async () => {
    const onSquarePress = jest.fn();
    const { rerender } = await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await act(async () => {
      rerender(
        <GameBoard
          board={boardWith(ENDGAME)}
          geometry={geometry}
          cellSize={20}
          onSquarePress={onSquarePress}
        />,
      );
    });

    await pressSquare('l1');
    await pressSquare('f7');

    expect(onSquarePress).toHaveBeenNthCalledWith(1, 143);
    expect(onSquarePress).toHaveBeenNthCalledWith(2, 65);
    expect(screen.getByLabelText('l1, dark square, ivory king')).toBeOnTheScreen();
  });

  it('pressing a square does not mutate or repaint the supplied position', async () => {
    const board = Object.freeze([...createInitialBoard(DEFAULT_RULES)]);
    const copy = [...board];
    const onSquarePress = jest.fn();

    await render(
      <GameBoard
        board={board}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await pressSquare('e6');
    await pressSquare('l1');

    expect(board).toEqual(copy);
    expect(screen.getByLabelText('l1, dark square, ivory man')).toBeOnTheScreen();
    expect(screen.getByLabelText('e6, dark square, empty')).toBeOnTheScreen();
    expect(onSquarePress).toHaveBeenCalledTimes(2);
  });

  it('reports empty playable squares as well as occupied ones', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={boardWith([['l1', PIECE.ivoryMan]])}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await pressSquare('e6');

    expect(onSquarePress).toHaveBeenCalledWith(geometry.parse('e6'));
  });
});
