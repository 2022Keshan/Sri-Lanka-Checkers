/**
 * Board geometry, square naming and initial position.
 *
 * Normative reference: `docs/BOARD_COORDINATES.md`.
 * - rows run 0 (top) to size-1 (bottom), columns 0 (left) to size-1 (right)
 * - index = row * size + col
 * - playable dark squares satisfy (row + col) % 2 === 0
 * - algebraic name: file a..l from the column, rank = size - row
 * - ivory sits at the bottom and moves first
 *
 * The board size and starting rows are read from the approved RuleSet, never
 * written as literals here.
 */

import { EngineError } from './errors';
import type { RuleSet } from './rules';
import {
  PIECE,
  type Color,
  type GameState,
  type PieceCode,
  type Square,
} from './types';

/** Dark squares in the approved orientation are the even-parity cells. */
const PLAYABLE_PARITY = 0;

export interface BoardGeometry {
  readonly size: number;
  readonly squareCount: number;
  readonly playableCount: number;
  /** Row of a square, 0 at the top. */
  rowOf(square: Square): number;
  /** Column of a square, 0 at the left. */
  colOf(square: Square): number;
  /** Index for a valid row and column; throws outside the board. */
  index(row: number, col: number): Square;
  /** Index for a possibly invalid row and column; null outside the board. */
  maybeIndex(row: number, col: number): Square | null;
  isPlayable(square: Square): boolean;
  isPlayableAt(row: number, col: number): boolean;
  name(square: Square): string;
  parse(name: string): Square;
}

function toSquare(value: number): Square {
  return value as Square;
}

function assertInteger(value: number, label: string): void {
  if (!Number.isInteger(value)) {
    throw new EngineError('SQUARE_OUT_OF_BOUNDS', `${label} must be an integer`);
  }
}

export function createGeometry(rules: RuleSet): BoardGeometry {
  const size = rules.board.size;
  const squareCount = size * size;
  const playableCount = squareCount / 2;

  const assertSquare = (square: number): void => {
    assertInteger(square, 'square');
    if (square < 0 || square >= squareCount) {
      throw new EngineError('SQUARE_OUT_OF_BOUNDS', String(square));
    }
  };

  const rowOf = (square: Square): number => {
    assertSquare(square);
    return Math.floor(square / size);
  };

  const colOf = (square: Square): number => {
    assertSquare(square);
    return square % size;
  };

  const maybeIndex = (row: number, col: number): Square | null => {
    if (!Number.isInteger(row) || !Number.isInteger(col)) {
      return null;
    }
    if (row < 0 || row >= size || col < 0 || col >= size) {
      return null;
    }
    return toSquare(row * size + col);
  };

  const index = (row: number, col: number): Square => {
    const square = maybeIndex(row, col);
    if (square === null) {
      throw new EngineError('SQUARE_OUT_OF_BOUNDS', `row ${row}, col ${col}`);
    }
    return square;
  };

  return Object.freeze({
    size,
    squareCount,
    playableCount,
    rowOf,
    colOf,
    index,
    maybeIndex,
    isPlayableAt: (row: number, col: number) =>
      maybeIndex(row, col) !== null && (row + col) % 2 === PLAYABLE_PARITY,
    isPlayable: (square: Square) => {
      const row = rowOf(square);
      const col = colOf(square);
      return (row + col) % 2 === PLAYABLE_PARITY;
    },
    name: (square: Square) => {
      const row = rowOf(square);
      const col = colOf(square);
      const file = String.fromCharCode('a'.charCodeAt(0) + col);
      return `${file}${size - row}`;
    },
    parse: (value: string) => {
      if (value !== value.trim() || value !== value.toLowerCase()) {
        throw new EngineError('INVALID_SQUARE_NAME', value);
      }
      const match = /^([a-z])([0-9]{1,2})$/.exec(value);
      if (match === null) {
        throw new EngineError('INVALID_SQUARE_NAME', value);
      }
      const file = (match[1] as string).charCodeAt(0) - 'a'.charCodeAt(0);
      const rank = Number(match[2]);
      if (file < 0 || file >= size || rank < 1 || rank > size) {
        throw new EngineError('INVALID_SQUARE_NAME', value);
      }
      return index(size - rank, file);
    },
  });
}

export function createEmptyBoard(rules: RuleSet): PieceCode[] {
  return Array.from({ length: rules.board.size * rules.board.size }, () => PIECE.empty);
}

/**
 * Starting position: ebony on the top five rows, ivory on the bottom five,
 * two empty middle rows, only playable squares occupied.
 */
export function createInitialBoard(rules: RuleSet): PieceCode[] {
  const geometry = createGeometry(rules);
  const board = createEmptyBoard(rules);
  const rows = rules.pieces.startingRowsPerPlayer;

  for (let row = 0; row < geometry.size; row += 1) {
    const owner: Color | null =
      row < rows ? 'ebony' : row >= geometry.size - rows ? 'ivory' : null;
    if (owner === null) {
      continue;
    }
    for (let col = 0; col < geometry.size; col += 1) {
      if (geometry.isPlayableAt(row, col)) {
        board[geometry.index(row, col)] =
          owner === 'ivory' ? PIECE.ivoryMan : PIECE.ebonyMan;
      }
    }
  }

  return board;
}

export function createInitialState(rules: RuleSet): GameState {
  return Object.freeze({
    rules,
    board: Object.freeze(createInitialBoard(rules)),
    turn: 'ivory',
    quietPlies: 0,
    ply: 0,
    captured: Object.freeze({ ivory: 0, ebony: 0 }),
    status: Object.freeze({ kind: 'active' } as const),
    history: Object.freeze([]),
  });
}

/** Piece at a square; a square is always in range by construction. */
export function pieceAt(board: readonly PieceCode[], square: Square): PieceCode {
  return board[square] ?? PIECE.empty;
}

export function colorOf(piece: PieceCode): Color | null {
  switch (piece) {
    case PIECE.ivoryMan:
    case PIECE.ivoryKing:
      return 'ivory';
    case PIECE.ebonyMan:
    case PIECE.ebonyKing:
      return 'ebony';
    default:
      return null;
  }
}

export function isMan(piece: PieceCode): boolean {
  return piece === PIECE.ivoryMan || piece === PIECE.ebonyMan;
}

export function isKing(piece: PieceCode): boolean {
  return piece === PIECE.ivoryKing || piece === PIECE.ebonyKing;
}

export function isOwnPiece(piece: PieceCode, color: Color): boolean {
  return colorOf(piece) === color;
}

export function isEnemyPiece(piece: PieceCode, color: Color): boolean {
  const owner = colorOf(piece);
  return owner !== null && owner !== color;
}

export function pieceCode(color: Color, kind: 'man' | 'king'): PieceCode {
  if (color === 'ivory') {
    return kind === 'man' ? PIECE.ivoryMan : PIECE.ivoryKing;
  }
  return kind === 'man' ? PIECE.ebonyMan : PIECE.ebonyKing;
}
