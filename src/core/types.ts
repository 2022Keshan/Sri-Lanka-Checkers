/**
 * Shared engine types. No React, no platform APIs, no rule values.
 *
 * Board geometry and naming are defined in `docs/BOARD_COORDINATES.md`.
 * Index = row * rules.board.size + col, rows 0 (top) to 11 (bottom).
 */

import type { RuleSet } from './rules';

export type Color = 'ivory' | 'ebony';

/** Piece codes stored in the flat board array. */
export const PIECE = {
  empty: 0,
  ivoryMan: 1,
  ivoryKing: 2,
  ebonyMan: 3,
  ebonyKing: 4,
} as const;

export type PieceCode = (typeof PIECE)[keyof typeof PIECE];

declare const squareBrand: unique symbol;

/** Validated index into the board array, 0..143 for a 12x12 board. */
export type Square = number & { readonly [squareBrand]: 'Square' };

export type GameStatus =
  | { readonly kind: 'active' }
  | {
      readonly kind: 'win';
      readonly winner: Color;
      readonly reason: 'all-captured' | 'no-moves';
    }
  | { readonly kind: 'draw'; readonly reason: 'king-only' | 'quiet-moves' };

/**
 * One move, quiet or capturing.
 * - quiet: `path` has one landing square, `captures` is empty.
 * - capture: `path` has one landing per captured piece, same length as `captures`.
 */
export interface Move {
  readonly from: Square;
  readonly path: readonly Square[];
  readonly captures: readonly Square[];
  readonly promotes: boolean;
}

/** Everything needed to restore a position exactly. */
export interface PositionSnapshot {
  readonly board: readonly PieceCode[];
  readonly turn: Color;
  readonly quietPlies: number;
  readonly ply: number;
  readonly captured: Readonly<Record<Color, number>>;
  readonly status: GameStatus;
}

export interface GameState {
  readonly rules: RuleSet;
  readonly board: readonly PieceCode[];
  readonly turn: Color;
  /** Plies since the last capture or man move; resets to 0 on either. */
  readonly quietPlies: number;
  readonly ply: number;
  readonly captured: Readonly<Record<Color, number>>;
  readonly status: GameStatus;
  /** Previous positions, oldest first. Used by undo. */
  readonly history: readonly PositionSnapshot[];
}
