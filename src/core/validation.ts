/**
 * Move identity and legality helpers (M3.6).
 *
 * A move is identified by its from-square, complete landing path, captured
 * squares in order, and promotion flag. Two legal moves therefore never share
 * a key, and the same move always produces the same key.
 */

import { legalMovesFrom } from './movegen';
import type { GameState, Move } from './types';

/** Stable, deterministic identity string for a move. */
export function moveKey(move: Move): string {
  return [
    move.from,
    move.path.join('.'),
    move.captures.join('.'),
    move.promotes ? '1' : '0',
  ].join(':');
}

/** True when `move` appears in the legal set for its starting square. */
export function isLegalMove(state: GameState, move: Move): boolean {
  const key = moveKey(move);
  return legalMovesFrom(state, move.from).some((candidate) => moveKey(candidate) === key);
}
