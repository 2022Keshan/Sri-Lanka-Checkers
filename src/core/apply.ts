/**
 * Move application and unlimited undo (M3.5).
 *
 * Every function is pure and returns frozen, immutable state.
 */

import { colorOf, pieceAt } from './board';
import { EngineError } from './errors';
import { legalMovesFrom } from './movegen';
import { opponent, statusOf } from './status';
import {
  PIECE,
  type Color,
  type GameState,
  type Move,
  type PieceCode,
  type PositionSnapshot,
  type Square,
} from './types';

function sameSquares(a: readonly Square[], b: readonly Square[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function movesEqual(a: Move, b: Move): boolean {
  return (
    a.from === b.from &&
    a.promotes === b.promotes &&
    sameSquares(a.path, b.path) &&
    sameSquares(a.captures, b.captures)
  );
}

function promotedPiece(piece: PieceCode, color: Color): PieceCode {
  if (piece === PIECE.ivoryMan && color === 'ivory') {
    return PIECE.ivoryKing;
  }
  if (piece === PIECE.ebonyMan && color === 'ebony') {
    return PIECE.ebonyKing;
  }
  return piece;
}

function snapshotOf(state: GameState): PositionSnapshot {
  return Object.freeze({
    board: Object.freeze([...state.board]),
    turn: state.turn,
    quietPlies: state.quietPlies,
    ply: state.ply,
    captured: Object.freeze({ ...state.captured }),
    status: state.status,
  });
}

/**
 * Validate and apply `move` to `state`, returning a new immutable `GameState`.
 * Throws `EngineError` if the state is invalid, the game is over, or the move is illegal.
 */
export function applyMove(state: GameState, move: Move): GameState {
  const expectedLength = state.rules.board.size * state.rules.board.size;
  if (state.board.length !== expectedLength) {
    throw new EngineError('INVALID_BOARD', `expected ${expectedLength} squares`);
  }

  if (state.status.kind !== 'active') {
    throw new EngineError('GAME_OVER');
  }

  const movingPiece = pieceAt(state.board, move.from);
  if (movingPiece === PIECE.empty) {
    throw new EngineError('NO_PIECE');
  }
  if (colorOf(movingPiece) !== state.turn) {
    throw new EngineError('NOT_YOUR_PIECE');
  }

  const legal = legalMovesFrom(state, move.from);
  const matched = legal.find((candidate) => movesEqual(candidate, move));
  if (!matched) {
    throw new EngineError('ILLEGAL_MOVE');
  }

  const nextBoard = [...state.board];
  nextBoard[matched.from] = PIECE.empty;
  for (const capturedSquare of matched.captures) {
    nextBoard[capturedSquare] = PIECE.empty;
  }

  const destination = matched.path[matched.path.length - 1];
  if (destination === undefined) {
    throw new EngineError('ILLEGAL_MOVE', 'empty path');
  }

  nextBoard[destination] = matched.promotes
    ? promotedPiece(movingPiece, state.turn)
    : movingPiece;

  const isManMove = movingPiece === PIECE.ivoryMan || movingPiece === PIECE.ebonyMan;
  const nextQuietPlies =
    matched.captures.length > 0 || isManMove ? 0 : state.quietPlies + 1;

  const nextCaptured = Object.freeze({
    ...state.captured,
    [state.turn]: state.captured[state.turn] + matched.captures.length,
  });

  const nextHistory = Object.freeze([...state.history, snapshotOf(state)]);

  const provisional: GameState = {
    rules: state.rules,
    board: Object.freeze(nextBoard),
    turn: opponent(state.turn),
    quietPlies: nextQuietPlies,
    ply: state.ply + 1,
    captured: nextCaptured,
    status: state.status,
    history: nextHistory,
  };

  const nextStatus = statusOf(provisional);

  return Object.freeze({
    ...provisional,
    status: nextStatus,
  });
}

/** True when at least one move can be undone. */
export function canUndo(state: GameState): boolean {
  return state.history.length > 0;
}

/**
 * Restore the exact previous `GameState` from `state.history`.
 * Throws `EngineError('NOTHING_TO_UNDO')` when history is empty.
 */
export function undo(state: GameState): GameState {
  if (state.history.length === 0) {
    throw new EngineError('NOTHING_TO_UNDO');
  }

  const previous = state.history[state.history.length - 1];
  if (!previous) {
    throw new EngineError('NOTHING_TO_UNDO');
  }

  return Object.freeze({
    rules: state.rules,
    board: previous.board,
    turn: previous.turn,
    quietPlies: previous.quietPlies,
    ply: previous.ply,
    captured: previous.captured,
    status: previous.status,
    history: Object.freeze(state.history.slice(0, -1)),
  });
}
