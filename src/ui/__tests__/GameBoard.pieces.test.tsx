import { render, screen, within } from '@testing-library/react-native';

import { DEFAULT_RULES, PIECE, createInitialBoard, pieceCode, type PieceCode } from '@core/index';

import { GameBoard } from '../components/GameBoard';
import { pieceDiameterForCell } from '../pieceLayout';
import { boardWith, geometry, type Placement } from './boardFixtures';

function renderBoard(board: readonly PieceCode[], cellSize: number) {
  return render(<GameBoard board={board} geometry={geometry} cellSize={cellSize} />);
}

const FOUR_SQUARES = ['a12', 'c10', 'f7', 'l1'] as const;

/** All four engine codes, each on its own playable square. */
function fourTypeBoard(): PieceCode[] {
  const placements: Placement[] = [
    [FOUR_SQUARES[0], pieceCode('ivory', 'man')],
    [FOUR_SQUARES[1], pieceCode('ivory', 'king')],
    [FOUR_SQUARES[2], pieceCode('ebony', 'man')],
    [FOUR_SQUARES[3], pieceCode('ebony', 'king')],
  ];
  return boardWith(placements);
}

/**
 * M4.3 piece contract at board level: the rendered piece type comes straight
 * from the engine code stored in the board, the size derives from the cell, and
 * the board stays a pure renderer.
 */
describe('GameBoard pieces', () => {
  it('paints one piece type per engine code and no more', async () => {
    await renderBoard(fourTypeBoard(), 30);
    const board = within(screen.getByTestId('game-board'));

    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(1);
    expect(board.getAllByTestId('piece-ivory-king')).toHaveLength(1);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(1);
    expect(board.getAllByTestId('piece-ebony-king')).toHaveLength(1);
    expect(board.getAllByTestId('piece-king-crown')).toHaveLength(2);
  });

  it('takes the piece size from the cell, not from the piece type', async () => {
    const diameter = pieceDiameterForCell(30);
    await renderBoard(createInitialBoard(DEFAULT_RULES), 30);
    const board = within(screen.getByTestId('game-board'));

    for (const piece of board.getAllByTestId(/^piece-(ivory|ebony)-(man|king)$/)) {
      expect(piece).toHaveStyle({ width: diameter, height: diameter });
    }
  });

  it('keeps every piece the same size on the same board', async () => {
    const diameter = pieceDiameterForCell(23);
    await renderBoard(fourTypeBoard(), 23);
    const board = within(screen.getByTestId('game-board'));

    for (const piece of board.getAllByTestId(/^piece-(ivory|ebony)-(man|king)$/)) {
      expect(piece).toHaveStyle({ width: diameter, height: diameter });
    }
  });

  it('rescales every piece when the board cell size changes', async () => {
    const board = fourTypeBoard();
    const view = await renderBoard(board, 23);
    const piece = () => screen.getAllByTestId('piece-ivory-man')[0]!;

    expect(piece()).toHaveStyle({ width: pieceDiameterForCell(23) });

    await view.rerender(<GameBoard board={board} geometry={geometry} cellSize={46} />);

    expect(piece()).toHaveStyle({ width: pieceDiameterForCell(46) });
  });

  it('renders exactly one piece per occupied square in the accepted setup', async () => {
    await renderBoard(createInitialBoard(DEFAULT_RULES), 26);
    const board = within(screen.getByTestId('game-board'));

    expect(board.getAllByTestId(/^piece-(ivory|ebony)-(man|king)$/)).toHaveLength(60);
    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(30);
  });

  it('leaves the engine board untouched and adds no pieces of its own', async () => {
    const board = fourTypeBoard();
    const before = [...board];

    await renderBoard(board, 30);

    expect(board).toEqual(before);
    expect(board.filter((code) => code !== PIECE.empty)).toHaveLength(4);
  });
});
