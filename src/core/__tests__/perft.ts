/**
 * Deterministic perft utility for the core engine (M3.7).
 *
 * Counting convention
 * -------------------
 * One node is one complete legal turn, not one individual jump. A multi-capture
 * chain is a single `Move` and therefore contributes one node at depth 1.
 *
 * - `perft(state, 0)` is always 1.
 * - For depth > 0, every legal move is applied through `applyMove`, then the
 *   child position is counted at depth - 1. A finished position has no legal
 *   continuation, so a positive depth returns 0 there.
 * - The input state is never mutated.
 *
 * Terminal detection uses `state.status`; `applyMove` is authoritative for the
 * resulting position.
 */

import { applyMove } from '../apply';
import { legalMoves } from '../movegen';
import type { GameState } from '../types';

export function perft(state: GameState, depth: number): number {
  if (!Number.isSafeInteger(depth) || depth < 0) {
    throw new Error(`perft depth must be a non-negative safe integer, got ${depth}`);
  }
  if (depth === 0) {
    return 1;
  }
  if (state.status.kind !== 'active') {
    return 0;
  }

  let nodes = 0;
  for (const move of legalMoves(state)) {
    nodes += perft(applyMove(state, move), depth - 1);
  }
  return nodes;
}

/** Per-move split for manual verification and exploratory reporting. */
export function perftDivide(
  state: GameState,
  depth: number,
): readonly { readonly move: string; readonly nodes: number }[] {
  if (!Number.isSafeInteger(depth) || depth < 1) {
    throw new Error('perftDivide depth must be a positive safe integer');
  }
  return Object.freeze(
    legalMoves(state).map((move) =>
      Object.freeze({
        move: `${move.from}:${move.path.join('.')}:${move.captures.join('.')}:${move.promotes ? 1 : 0}`,
        nodes: perft(applyMove(state, move), depth - 1),
      }),
    ),
  );
}
