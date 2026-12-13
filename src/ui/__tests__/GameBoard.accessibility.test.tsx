import { render, screen } from '@testing-library/react-native';

import { createInitialBoard, DEFAULT_RULES } from '@core/index';

import { GameBoard } from '../components/GameBoard';
import { boardWith, geometry, MIDGAME } from './boardFixtures';

/** Accessibility contract for coordinates, occupants and interaction modes. */
describe('GameBoard accessibility', () => {
  it('announces the coordinate, square type and occupant', async () => {
    await render(<GameBoard board={boardWith(MIDGAME)} geometry={geometry} cellSize={20} />);

    expect(screen.getByLabelText('a12, dark square, ebony king')).toBeOnTheScreen();
    expect(screen.getByLabelText('a1, light square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('b7, dark square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('d5, dark square, ivory king')).toBeOnTheScreen();
    expect(screen.getByLabelText('b5, dark square, ivory man')).toBeOnTheScreen();
  });

  it('distinguishes men from kings for both sides', async () => {
    await render(<GameBoard board={boardWith(MIDGAME)} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByLabelText(/ivory man$/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/ivory king$/)).toHaveLength(1);
    expect(screen.getAllByLabelText(/ebony man$/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/ebony king$/)).toHaveLength(1);
  });

  it('exposes playable squares as buttons only when interaction is enabled', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    expect(screen.getByTestId('square-l1').props.accessibilityRole).toBe('button');
    expect(screen.getByTestId('square-l1').props.accessibilityState).toEqual({ disabled: false });
    expect(screen.getByTestId('square-a1').props.accessibilityRole).toBe('image');
  });

  it('separates disabled and read-only states from an interactive board', async () => {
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

    expect(screen.getByTestId('square-l1').props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByTestId('square-l1').props.accessibilityRole).toBe('image');
    expect(screen.getByLabelText('l1, dark square, ivory man, disabled')).toBeOnTheScreen();
  });

  it('announces a read-only board without implying a tap action', async () => {
    await render(
      <GameBoard
        board={createInitialBoard(DEFAULT_RULES)}
        geometry={geometry}
        cellSize={20}
        onSquarePress={jest.fn()}
        readOnly
      />,
    );

    expect(screen.getByTestId('square-l1').props.accessibilityState).toEqual({ disabled: true });
    expect(screen.getByTestId('square-l1').props.accessibilityRole).toBe('image');
    expect(screen.getByLabelText('l1, dark square, ivory man, read only')).toBeOnTheScreen();
  });

  it('keeps the board label available to assistive technology', async () => {
    await render(<GameBoard board={createInitialBoard(DEFAULT_RULES)} geometry={geometry} cellSize={20} />);

    expect(screen.getByLabelText(/12 by 12 checkers board/)).toBeOnTheScreen();
  });
});
