/**
 * Move generation. M3.3 scope: men, including complete capture chains.
 *
 * Implemented:
 * - man quiet steps, forward only (R4, repeats `rules.pieces.menMoveBackwards`)
 * - man capture chains, forwards and backwards, with direction changes (R5, R8)
 * - captured pieces stay on the board for the whole chain and block it (R9)
 * - no piece captured twice in one chain (R9)
 * - promotion only when the completed chain ends on the far row (R10)
 * - compulsory capture filtered across the whole side (R6)
 *
 * Not yet implemented, by milestone design:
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

/** Whether a man may jump along this row delta. */
function captureDirectionAllowed(rules: RuleSet, color: Color, rowDelta: number): boolean {
  return rules.pieces.menCaptureBackwards || rowDelta === forwardDelta(color);
}

interface JumpTarget {
  readonly over: Square;
  readonly landing: Square;
}

/**
 * Single jumps available to a man standing on `from`.
 *
 * The board is the real board, so pieces captured earlier in the same chain
 * are still present. `blocked` holds the squares captured so far: they stay
 * occupied and cannot be jumped again. `vacated` is the square the man left at
 * the start of the chain, which is empty for the rest of it.
 */
function manJumpTargets(
  board: readonly PieceCode[],
  geometry: BoardGeometry,
  rules: RuleSet,
  from: Square,
  color: Color,
  blocked: ReadonlySet<number>,
  vacated: Square | null = null,
): JumpTarget[] {
  const row = geometry.rowOf(from);
  const col = geometry.colOf(from);
  const targets: JumpTarget[] = [];

  for (const [rowDelta, colDelta] of DIAGONALS) {
    if (!captureDirectionAllowed(rules, color, rowDelta)) {
      continue;
    }
    const over = geometry.maybeIndex(row + rowDelta, col + colDelta);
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
    if (landing !== vacated && pieceAt(board, landing) !== PIECE.empty) {
      continue;
    }
    targets.push({ over, landing });
  }

  return targets;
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

/**
 * Every complete capture chain for one man, each represented as one move.
 *
 * The search extends while a jump exists, so a partial chain is never
 * returned: R8 forbids stopping early. Promotion is only evaluated on the final
 * square of the completed chain (R10), never mid-chain.
 */
function manCaptureChains(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
  color: Color,
): Move[] {
  const promotion = promotionRow(state.rules, color);
  const chains: Move[] = [];
  const captured: Square[] = [];
  const path: Square[] = [];
  const capturedSet = new Set<number>();

  const visit = (current: Square, capturedCount: number): void => {
    const targets = manJumpTargets(
      state.board,
      geometry,
      state.rules,
      current,
      color,
      capturedSet,
      from,
    );

    if (targets.length === 0) {
      if (capturedCount > 0) {
        chains.push(
          makeMove(from, path, captured, geometry.rowOf(current) === promotion),
        );
      }
      return;
    }

    for (const target of targets) {
      path.push(target.landing);
      captured.push(target.over);
      capturedSet.add(target.over);

      visit(target.landing, capturedCount + 1);

      capturedSet.delete(target.over);
      captured.pop();
      path.pop();
    }
  };

  visit(from, 0);
  return chains;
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

function moverSquares(state: GameState, from: Square | undefined): Square[] {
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

function sideHasCapture(state: GameState, geometry: BoardGeometry, color: Color): boolean {
  for (let square = 0; square < geometry.squareCount; square += 1) {
    const piece = pieceAt(state.board, square as Square);
    if (colorOf(piece) !== color) {
      continue;
    }
    if (piece !== PIECE.ivoryMan && piece !== PIECE.ebonyMan) {
      continue;
    }
    const from = square as Square;
    if (manJumpTargets(state.board, geometry, state.rules, from, color, new Set(), from).length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Every legal move for the side to move, or only those starting on `from`.
 * Compulsory capture is applied across the whole side, not per piece.
 */
export function generateMoves(state: GameState, from?: Square): readonly Move[] {
  const geometry = createGeometry(state.rules);
  const color = state.turn;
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
      captures.push(...manCaptureChains(state, geometry, square, color));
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

/** Legal moves for the side to move from one square. */
export function legalMovesFrom(state: GameState, from: Square): readonly Move[] {
  return generateMoves(state, from);
}

/** Legal moves for the side to move from every piece. */
export function legalMoves(state: GameState): readonly Move[] {
  return generateMoves(state);
}

/** True when the side to move has at least one capture. */
export function hasCaptureAvailable(state: GameState): boolean {
  const geometry = createGeometry(state.rules);
  return sideHasCapture(state, geometry, state.turn);
}
