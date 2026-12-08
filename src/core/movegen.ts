/**
 * Move generation. M3.2 scope: men only.
 *
 * Implemented:
 * - man quiet steps, forward only (R4, repeats `rules.pieces.menMoveBackwards`)
 * - man single captures, forwards and backwards (R5)
 * - compulsory capture filter: no quiet move while any capture exists (R6)
 *
 * Not yet implemented, by milestone design:
 * - capture chains (M3.3); a jump that could continue is withheld rather than
 *   offered as an early stop, which R8 forbids
 * - flying kings (M3.4), so kings generate no moves yet
 * - applying moves and recomputing status (M3.5)
 *
 * Every rule value is read from the RuleSet in the state. Nothing here
 * imports React, React Native or Expo.
 */

import {
  colorOf,
  createGeometry,
  isEnemyPiece,
  pieceAt,
  type BoardGeometry,
} from './board';
import type { RuleSet } from './rules';
import {
  PIECE,
  type Color,
  type GameState,
  type Move,
  type PieceCode,
  type Square,
} from './types';

/** Four diagonal directions as row/column deltas. */
const DIAGONALS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/** Rows move one step forward: ivory up the board, ebony down. */
function forwardDelta(color: Color): number {
  return color === 'ivory' ? -1 : 1;
}

function promotionRow(rules: RuleSet, color: Color): number {
  return color === 'ivory' ? 0 : rules.board.size - 1;
}

function makeMove(
  from: Square,
  path: readonly Square[],
  captures: readonly Square[],
  promotes: boolean,
): Move {
  return Object.freeze({
    from,
    path: Object.freeze([...path]),
    captures: Object.freeze([...captures]),
    promotes,
  });
}

function manStepDirections(rules: RuleSet, color: Color): readonly (readonly [number, number])[] {
  const forward = forwardDelta(color);
  const directions: (readonly [number, number])[] = [
    [forward, -1],
    [forward, 1],
  ];
  if (rules.pieces.menMoveBackwards) {
    directions.push([-forward, -1], [-forward, 1]);
  }
  return directions;
}

/**
 * Directions a man may jump along. When backward captures are disabled,
 * `captureDirectionAllowed` filters by the forward delta instead, because the
 * allowed direction depends on colour.
 */
function captureDirectionAllowed(
  rules: RuleSet,
  color: Color,
  rowDelta: number,
): boolean {
  return rules.pieces.menCaptureBackwards || rowDelta === forwardDelta(color);
}

interface JumpTarget {
  readonly over: Square;
  readonly landing: Square;
}

/** All single jumps a man on `from` could make, optionally ignoring squares. */
function manJumpTargets(
  board: readonly PieceCode[],
  geometry: BoardGeometry,
  rules: RuleSet,
  from: Square,
  color: Color,
  blocked: ReadonlySet<number>,
): JumpTarget[] {
  const row = geometry.rowOf(from);
  const col = geometry.colOf(from);
  const targets: JumpTarget[] = [];

  for (const [rowDelta, colDelta] of DIAGONALS) {
    if (!captureDirectionAllowed(rules, color, rowDelta)) {
      continue;
    }
    const overRow = row + rowDelta;
    const overCol = col + colDelta;
    const over = geometry.maybeIndex(overRow, overCol);
    if (over === null || blocked.has(over)) {
      continue;
    }
    if (!isEnemyPiece(pieceAt(board, over), color)) {
      continue;
    }
    const landing = geometry.maybeIndex(row + 2 * rowDelta, col + 2 * colDelta);
    if (landing === null || blocked.has(landing) || !geometry.isPlayable(landing)) {
      continue;
    }
    if (pieceAt(board, landing) !== PIECE.empty) {
      continue;
    }
    targets.push({ over, landing });
  }

  return targets;
}

/** True when the man would still have a jump after landing, i.e. a chain. */
function hasFurtherJump(
  board: readonly PieceCode[],
  geometry: BoardGeometry,
  rules: RuleSet,
  landing: Square,
  color: Color,
  justCaptured: Square,
): boolean {
  const blocked = new Set<number>([justCaptured]);
  return manJumpTargets(board, geometry, rules, landing, color, blocked).length > 0;
}

function manQuietMoves(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
  color: Color,
): Move[] {
  const row = geometry.rowOf(from);
  const col = geometry.colOf(from);
  const promotion = promotionRow(state.rules, color);
  const moves: Move[] = [];

  for (const [rowDelta, colDelta] of manStepDirections(state.rules, color)) {
    const target = geometry.maybeIndex(row + rowDelta, col + colDelta);
    if (target === null || !geometry.isPlayable(target)) {
      continue;
    }
    if (pieceAt(state.board, target) !== PIECE.empty) {
      continue;
    }
    moves.push(makeMove(from, [target], [], geometry.rowOf(target) === promotion));
  }

  return moves;
}

function manCaptures(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
  color: Color,
): Move[] {
  const promotion = promotionRow(state.rules, color);
  const complete: Move[] = [];

  for (const target of manJumpTargets(state.board, geometry, state.rules, from, color, new Set())) {
    if (hasFurtherJump(state.board, geometry, state.rules, target.landing, color, target.over)) {
      // Chains arrive in M3.3; an early stop is illegal under R8.
      continue;
    }
    complete.push(
      makeMove(from, [target.landing], [target.over], geometry.rowOf(target.landing) === promotion),
    );
  }

  return complete;
}

function compareMoves(a: Move, b: Move): number {
  if (a.from !== b.from) {
    return a.from - b.from;
  }
  const length = Math.max(a.path.length, b.path.length);
  for (let i = 0; i < length; i += 1) {
    const left = a.path[i] ?? -1;
    const right = b.path[i] ?? -1;
    if (left !== right) {
      return left - right;
    }
  }
  return a.captures.length - b.captures.length;
}

function moverSquares(
  state: GameState,
  from: Square | undefined,
): Square[] {
  if (from !== undefined) {
    return [from];
  }
  const squares: Square[] = [];
  state.board.forEach((piece, index) => {
    if (colorOf(piece) === state.turn) {
      squares.push(index as Square);
    }
  });
  return squares;
}

/**
 * Every legal move for the side to move, or only those starting on `from`.
 * Compulsory capture is applied across the whole side, not per piece.
 */
export function generateMoves(state: GameState, from?: Square): readonly Move[] {
  const geometry = createGeometry(state.rules);
  const color = state.turn;

  // Compulsory capture is a property of the whole side, even when the caller
  // only asks about one square.
  const anyCapture = state.rules.captures.compulsory
    ? sideHasCapture(state, geometry, color)
    : false;

  const quiet: Move[] = [];
  const captures: Move[] = [];

  for (const square of moverSquares(state, from)) {
    const piece = pieceAt(state.board, square);
    if (colorOf(piece) !== color) {
      continue;
    }
    if (piece === PIECE.ivoryMan || piece === PIECE.ebonyMan) {
      captures.push(...manCaptures(state, geometry, square, color));
      if (!anyCapture) {
        quiet.push(...manQuietMoves(state, geometry, square, color));
      }
    }
    // Kings are added in M3.4.
  }

  const moves = anyCapture ? captures : [...captures, ...quiet];
  moves.sort(compareMoves);
  return Object.freeze(moves);
}

function sideHasCapture(state: GameState, geometry: BoardGeometry, color: Color): boolean {
  for (let square = 0; square < geometry.squareCount; square += 1) {
    const piece = pieceAt(state.board, square as Square);
    if (colorOf(piece) !== color) {
      continue;
    }
    if (piece !== PIECE.ivoryMan && piece !== PIECE.ebonyMan) {
      continue;
    }
    if (manJumpTargets(state.board, geometry, state.rules, square as Square, color, new Set()).length > 0) {
      return true;
    }
  }
  return false;
}

/** Legal moves for the side to move from one square. */
export function legalMovesFrom(state: GameState, from: Square): readonly Move[] {
  return generateMoves(state, from);
}

/** Legal moves for the side to move from every piece. */
export function legalMoves(state: GameState): readonly Move[] {
  return generateMoves(state);
}

/** True when the side to move has at least one capture, complete or not. */
export function hasCaptureAvailable(state: GameState): boolean {
  const geometry = createGeometry(state.rules);
  return sideHasCapture(state, geometry, state.turn);
}
