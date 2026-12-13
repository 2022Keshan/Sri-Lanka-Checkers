import { render, screen, within } from '@testing-library/react-native';

import { PIECE, createEmptyBoard, createInitialBoard, DEFAULT_RULES, type PieceCode } from '@core/index';

import { GameBoard } from '../components/GameBoard';
import { ENDGAME, MIDGAME, MIXED, TERMINAL, boardWith, geometry } from './boardFixtures';

function renderBoard(board: readonly PieceCode[]) {
  return render(<GameBoard board={board} geometry={geometry} cellSize={20} />);
}

/**
 * Arbitrary-position contract: the board paints whatever the engine supplies.
 * It must never assume the starting arrangement or a 60-piece material count.
 */
describe('GameBoard arbitrary positions', () => {
  it('renders the engine starting position without a fixture copy', async () => {
    await renderBoard(createInitialBoard(DEFAULT_RULES));
    const board = within(screen.getByTestId('game-board'));

    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(30);
    expect(board.queryAllByTestId(/piece-.*-king/)).toHaveLength(0);
  });

  it('renders an empty board with all 144 squares and no pieces', async () => {
    await renderBoard(createEmptyBoard(DEFAULT_RULES));

    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
    expect(screen.queryAllByTestId(/^piece-(ivory|ebony)-/)).toHaveLength(0);
  });

  it('renders men and kings for both sides', async () => {
    await renderBoard(boardWith(MIXED));

    expect(screen.getByTestId('piece-ebony-man')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-ebony-king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-ivory-king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-ivory-man')).toBeOnTheScreen();
    expect(screen.getByLabelText('a12, dark square, ebony man')).toBeOnTheScreen();
    expect(screen.getByLabelText('b11, dark square, ebony king')).toBeOnTheScreen();
  });

  it('leaves untouched playable and light squares empty', async () => {
    await renderBoard(boardWith(MIXED));

    expect(screen.getByLabelText('f7, dark square, empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('a1, light square, empty')).toBeOnTheScreen();
  });

  it('renders a representative middlegame position', async () => {
    await renderBoard(boardWith(MIDGAME));
    const board = within(screen.getByTestId('game-board'));

    expect(board.getAllByTestId(/^piece-(ivory|ebony)-/)).toHaveLength(MIDGAME.length);
    expect(board.getAllByTestId('piece-ivory-king')).toHaveLength(1);
    expect(board.getAllByTestId('piece-ebony-king')).toHaveLength(1);
    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(4);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(4);
  });

  it('renders an endgame position with promoted pieces', async () => {
    await renderBoard(boardWith(ENDGAME));
    const board = within(screen.getByTestId('game-board'));

    expect(board.getAllByTestId(/^piece-(ivory|ebony)-/)).toHaveLength(3);
    expect(screen.getByLabelText('l1, dark square, ivory king')).toBeOnTheScreen();
    expect(screen.getByLabelText('a12, dark square, ebony king')).toBeOnTheScreen();
    expect(screen.getByLabelText('f7, dark square, ivory man')).toBeOnTheScreen();
  });

  it('renders a terminal position with one side cleared from the board', async () => {
    await renderBoard(boardWith(TERMINAL));
    const board = within(screen.getByTestId('game-board'));

    expect(board.queryAllByTestId(/^piece-ebony-/)).toHaveLength(0);
    expect(board.getAllByTestId(/^piece-ivory-/)).toHaveLength(2);
  });

  it('does not require the board array to be a full starting position', async () => {
    const sparse = createEmptyBoard(DEFAULT_RULES);
    sparse[geometry.parse('l1')] = PIECE.ivoryKing;

    await renderBoard(sparse);

    expect(screen.getByLabelText('l1, dark square, ivory king')).toBeOnTheScreen();
    expect(screen.queryAllByTestId(/^piece-(ivory|ebony)-/)).toHaveLength(1);
  });
});
