/**
 * Public engine factory (M3.6).
 *
 * `createEngine` binds a rule set once and exposes the supported engine
 * operations. It is a thin facade over the existing pure modules; no rule or
 * gameplay logic is duplicated here.
 */

import { applyMove, canUndo, undo } from './apply';
import { createInitialState } from './board';
import { legalMoves, legalMovesFrom } from './movegen';
import { DEFAULT_RULES, type RuleSet } from './rules';
import { deserialize, serialize } from './serialize';
import { statusOf } from './status';
import type { GameState, GameStatus, Move, Square } from './types';
import { isLegalMove, moveKey } from './validation';

export interface CheckersEngine {
  readonly rules: RuleSet;
  createInitialState(): GameState;
  legalMoves(state: GameState): readonly Move[];
  legalMovesFrom(state: GameState, from: Square): readonly Move[];
  isLegalMove(state: GameState, move: Move): boolean;
  applyMove(state: GameState, move: Move): GameState;
  undo(state: GameState): GameState;
  canUndo(state: GameState): boolean;
  statusOf(state: GameState): GameStatus;
  moveKey(move: Move): string;
  serialize(state: GameState): string;
  deserialize(json: string): GameState;
}

/** Bind a rule set (approved set by default) and return the engine facade. */
export function createEngine(rules: RuleSet = DEFAULT_RULES): CheckersEngine {
  return Object.freeze({
    rules,
    createInitialState: () => createInitialState(rules),
    legalMoves,
    legalMovesFrom,
    isLegalMove,
    applyMove,
    undo,
    canUndo,
    statusOf,
    moveKey,
    serialize,
    deserialize,
  });
}
