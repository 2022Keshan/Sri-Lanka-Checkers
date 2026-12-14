import {
  DEFAULT_RULES,
  PIECE,
  createEmptyBoard,
  createGeometry,
  statusOf,
  type Color,
  type GameState,
  type GameStatus,
  type PieceCode,
  type Square,
} from '@core/index';
import { createGameSession, type GameSession } from '@state/gameSession';

/**
 * Test-only positions for difficult gameplay situations: promotion, capture
 * chains, flying kings and endgames. They never appear as game modes in the app.
 */

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

export function squareName(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

export function squareIndex(row: number, col: number): Square {
  return geometry.index(row, col);
}

const PIECE_BY_CHAR: Readonly<Record<string, PieceCode>> = {
  o: PIECE.ivoryMan,
  O: PIECE.ivoryKing,
  x: PIECE.ebonyMan,
  X: PIECE.ebonyKing,
};

export interface FixtureOptions {
  readonly turn?: Color;
  readonly quietPlies?: number;
}

export function fixtureState(
  pieces: Readonly<Record<string, string>>,
  options: FixtureOptions = {},
): GameState {
  const board = createEmptyBoard(rules);
  for (const [name, char] of Object.entries(pieces)) {
    const piece = PIECE_BY_CHAR[char];
    if (piece === undefined) {
      throw new Error(`unknown fixture piece ${char}`);
    }
    board[geometry.parse(name)] = piece;
  }

  const base: GameState = {
    rules,
    board: Object.freeze(board),
    turn: options.turn ?? 'ivory',
    quietPlies: options.quietPlies ?? 0,
    ply: 0,
    captured: Object.freeze({ ivory: 0, ebony: 0 }),
    status: Object.freeze({ kind: 'active' }) as GameStatus,
    history: Object.freeze([]),
  };
  return Object.freeze({ ...base, status: statusOf(base) });
}

export function fixtureSession(
  pieces: Readonly<Record<string, string>>,
  options: FixtureOptions = {},
): GameSession {
  return createGameSession(fixtureState(pieces, options));
}
