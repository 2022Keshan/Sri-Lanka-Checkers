import {
  DEFAULT_RULES,
  PIECE,
  createEmptyBoard,
  createGeometry,
  createInitialBoard,
  type PieceCode,
} from '@core/index';

export const geometry = createGeometry(DEFAULT_RULES);

export type Placement = readonly [name: string, piece: PieceCode];

/** Builds a board from algebraic square names so tests read like positions. */
export function boardWith(placements: readonly Placement[]): PieceCode[] {
  const board = createEmptyBoard(DEFAULT_RULES);
  for (const [name, piece] of placements) {
    board[geometry.parse(name)] = piece;
  }
  return board;
}

/** Starting position, used wherever a realistic board is enough. */
export function initialBoard(): readonly PieceCode[] {
  return createInitialBoard(DEFAULT_RULES);
}

/** A plausible middlegame: both sides keep men and kings, most files empty. */
export const MIDGAME: readonly Placement[] = [
  ['a12', PIECE.ebonyKing],
  ['c10', PIECE.ebonyMan],
  ['f9', PIECE.ebonyMan],
  ['h11', PIECE.ebonyMan],
  ['b5', PIECE.ivoryMan],
  ['d5', PIECE.ivoryKing],
  ['g4', PIECE.ivoryMan],
  ['l1', PIECE.ivoryMan],
  ['e6', PIECE.ebonyMan],
  ['i2', PIECE.ivoryMan],
];

/** Few pieces left, both sides promoted. */
export const ENDGAME: readonly Placement[] = [
  ['a12', PIECE.ebonyKing],
  ['l1', PIECE.ivoryKing],
  ['f7', PIECE.ivoryMan],
];

/** A finished-looking board: a single side remains. */
export const TERMINAL: readonly Placement[] = [
  ['l1', PIECE.ivoryKing],
  ['e4', PIECE.ivoryMan],
];

export const MIXED: readonly Placement[] = [
  ['a12', PIECE.ebonyMan],
  ['b11', PIECE.ebonyKing],
  ['k2', PIECE.ivoryKing],
  ['l1', PIECE.ivoryMan],
];
