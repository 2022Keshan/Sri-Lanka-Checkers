import { render, screen } from '@testing-library/react-native';

import { GameBoard } from '../components/GameBoard';
import { geometry, initialBoard } from './boardFixtures';
import { pressSquare } from './pressSquare';

/**
 * Geometry contract: engine indices and rendered cells agree exactly.
 * Reference values come from docs/BOARD_COORDINATES.md.
 */
describe('GameBoard geometry', () => {
  it('renders exactly 144 cells in twelve rows of twelve', async () => {
    await render(<GameBoard board={initialBoard()} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
    expect(screen.getAllByTestId(/^board-row-/)).toHaveLength(12);

    for (let row = 0; row < 12; row += 1) {
      expect(screen.getByTestId(`board-row-${row}`).children).toHaveLength(12);
    }
  });

  it('paints exactly 72 playable and 72 non-playable squares', async () => {
    await render(<GameBoard board={initialBoard()} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByLabelText(/dark square/)).toHaveLength(72);
    expect(screen.getAllByLabelText(/light square/)).toHaveLength(72);
    expect(geometry.playableCount).toBe(72);
  });

  it('maps the reference squares to the approved indices', async () => {
    expect(geometry.parse('a12')).toBe(0);
    expect(geometry.parse('l12')).toBe(11);
    expect(geometry.parse('a1')).toBe(132);
    expect(geometry.parse('l1')).toBe(143);
    expect(geometry.parse('f7')).toBe(65);
  });

  it('places the four corners on the expected shade and orientation', async () => {
    await render(<GameBoard board={initialBoard()} geometry={geometry} cellSize={20} />);

    expect(screen.getByLabelText('a12, dark square, ebony man')).toBeOnTheScreen();
    expect(screen.getByLabelText('l12, light square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('a1, light square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('l1, dark square, ivory man')).toBeOnTheScreen();
  });

  it('reports the engine index of every reference square when tapped', async () => {
    const onSquarePress = jest.fn();
    await render(
      <GameBoard
        board={initialBoard()}
        geometry={geometry}
        cellSize={20}
        onSquarePress={onSquarePress}
      />,
    );

    await pressSquare('a12');
    await pressSquare('l12');
    await pressSquare('a1');
    await pressSquare('l1');
    await pressSquare('f7');

    expect(onSquarePress.mock.calls.map(([square]) => square)).toEqual([0, 143, 65]);
  });

  it('keeps ivory at the bottom and ebony at the top', async () => {
    await render(<GameBoard board={initialBoard()} geometry={geometry} cellSize={20} />);

    expect(screen.getByTestId('square-a12')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^a12, .*ebony man/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^l1, .*ivory man/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^e6, .*empty/)).toBeOnTheScreen();
  });
});
