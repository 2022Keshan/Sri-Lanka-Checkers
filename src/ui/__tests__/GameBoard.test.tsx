import { render, screen } from '@testing-library/react-native';

import { DEFAULT_RULES, PIECE, createGeometry, createInitialBoard } from '@core/index';

import { BoardSquare } from '../components/BoardSquare';
import { GameBoard } from '../components/GameBoard';

const geometry = createGeometry(DEFAULT_RULES);
const initialBoard = createInitialBoard(DEFAULT_RULES);

describe('GameBoard', () => {
  it('renders exactly 144 squares for the 12 x 12 board', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
  });

  it('renders twelve rows of twelve cells', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByTestId(/^board-row-/)).toHaveLength(12);
    const firstRow = screen.getByTestId('board-row-0');
    expect(firstRow.children).toHaveLength(12);
  });

  it('paints 72 playable dark squares and 72 light squares', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={20} />);

    expect(screen.getAllByLabelText(/dark square/)).toHaveLength(72);
    expect(screen.getAllByLabelText(/light square/)).toHaveLength(72);
  });

  it('takes the position from the engine initial board', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={24} />);

    expect(screen.getByLabelText('l1, dark square, ivory man')).toBeOnTheScreen();
    expect(screen.getByLabelText('a12, dark square, ebony man')).toBeOnTheScreen();
    expect(screen.getByLabelText('a1, light square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('f7, dark square, empty')).toBeOnTheScreen();
  });

  it('renders 60 men, 30 per side, from the engine board', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={24} />);

    expect(screen.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(screen.getAllByTestId('piece-ebony-man')).toHaveLength(30);
  });

  it('leaves the two middle rows empty', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={24} />);

    for (const name of ['b7', 'l7', 'a6', 'k6']) {
      expect(screen.getByLabelText(`${name}, dark square, empty`)).toBeOnTheScreen();
    }
    expect(screen.getByLabelText('a7, light square, empty')).toBeOnTheScreen();
  });

  it('keeps the board square by building it from one cell size', async () => {
    await render(<GameBoard board={initialBoard} geometry={geometry} cellSize={20} />);

    const board = screen.getByTestId('game-board');
    expect(board.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 240, height: 240 })]),
    );
  });

  it('renders highlights supplied by a future controller', async () => {
    await render(
      <GameBoard
        board={initialBoard}
        geometry={geometry}
        cellSize={24}
        highlights={{ 143: 'legal-destination', 132: 'selected' }}
      />,
    );

    expect(screen.getByLabelText(/^l1, dark square, ivory man, legal destination/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^a1, light square, empty, selected/)).toBeOnTheScreen();
  });
});

describe('BoardSquare', () => {
  it('describes a light square with no piece', async () => {
    await render(
      <BoardSquare playable={false} piece={PIECE.empty} cellSize={20} name="a1" />,
    );

    expect(screen.getByLabelText('a1, light square, empty')).toBeOnTheScreen();
  });

  it('describes a king on a playable square', async () => {
    await render(
      <BoardSquare playable piece={PIECE.ivoryKing} cellSize={20} name="l1" />,
    );

    expect(screen.getByLabelText('l1, dark square, ivory king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-ivory-king')).toBeOnTheScreen();
  });
});
