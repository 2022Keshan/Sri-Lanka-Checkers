/**
 * Move generation. M3.4 scope: men and flying kings, including capture chains.
 *
 * Implemented:
 * - man quiet steps, forward only (R4)
 * - man capture chains, forwards and backwards, with direction changes (R5, R8)
 * - flying king quiet slides and capture chains at any distance (R12-R14)
 * - captured pieces stay on the board for the whole chain and block it (R9)
 * - no piece captured twice in one chain (R9)
 * - promotion only for men, only when the completed chain ends on the far row (R10)
 * - compulsory capture filtered across the whole side (R6)
 *
 * Not yet implemented, by milestone design:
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

type Kind = 'man' | 'king';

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

interface Jump {
  readonly over: Square;
  readonly landings: readonly Square[];
  readonly rowDelta: number;
  readonly colDelta: number;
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

function manJumps(
  board: readonly PieceCode[],
  geometry: BoardGeometry,
  rules: RuleSet,
  from: Square,
  color: Color,
  captured: ReadonlySet<number>,
  vacated: Square | null,
): Jump[] {
  return manJumpTargets(board, geometry, rules, from, color, captured, vacated).map((target) => ({
    over: target.over,
    landings: [target.landing],
    rowDelta: geometry.rowOf(target.over) - geometry.rowOf(from),
    colDelta: geometry.colOf(target.over) - geometry.colOf(from),
  }));
}

/**
 * Jumps available to a king, scanning each diagonal.
 *
 * The ray stops at the board edge, a captured square, or any occupied square.
 * The first occupied square may be captured if it holds an enemy; every empty
 * square beyond it, up to the next blocker, is then a landing option.
 */
function kingJumps(
  board: readonly PieceCode[],
  geometry: BoardGeometry,
  rules: RuleSet,
  from: Square,
  color: Color,
  blocked: ReadonlySet<number>,
  vacated: Square | null = null,
): Jump[] {
  const row = geometry.rowOf(from);
  const col = geometry.colOf(from);
  const jumps: Jump[] = [];

  for (const [rowDelta, colDelta] of DIAGONALS) {
    let overStep: number | null = null;

    for (let step = 1; ; step += 1) {
      const square = geometry.maybeIndex(row + rowDelta * step, col + colDelta * step);
      if (square === null || blocked.has(square)) {
        break;
      }
      if (square === vacated || pieceAt(board, square) === PIECE.empty) {
        continue;
      }
      if (isEnemyPiece(pieceAt(board, square), color)) {
        overStep = step;
      }
      break;
    }

    if (overStep === null) {
      continue;
    }
    if (!rules.kings.flying && overStep !== 1) {
      continue;
    }

    const over = geometry.maybeIndex(row + rowDelta * overStep, col + colDelta * overStep);
    if (over === null) {
      continue;
    }

    const landings: Square[] = [];
    for (let step = overStep + 1; ; step += 1) {
      const landing = geometry.maybeIndex(row + rowDelta * step, col + colDelta * step);
      if (landing === null || blocked.has(landing)) {
        break;
      }
      if (landing !== vacated && pieceAt(board, landing) !== PIECE.empty) {
        break;
      }
      landings.push(landing);
      if (!rules.kings.landsAnywhereBeyondCapture) {
        break;
      }
    }

    if (landings.length > 0) {
      jumps.push({ over, landings, rowDelta, colDelta });
    }
  }

  return jumps;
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

function kingQuietMoves(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
): Move[] {
  const row = geometry.rowOf(from);
  const col = geometry.colOf(from);
  const moves: Move[] = [];

  for (const [rowDelta, colDelta] of DIAGONALS) {
    for (let step = 1; ; step += 1) {
      const target = geometry.maybeIndex(row + rowDelta * step, col + colDelta * step);
      if (target === null || !geometry.isPlayable(target)) {
        break;
      }
      if (pieceAt(state.board, target) !== PIECE.empty) {
        break;
      }
      moves.push(makeMove(from, [target], [], false));
      if (!state.rules.kings.flying) {
        break;
      }
    }
  }

  return moves;
}

/**
 * Every complete capture chain for one piece, each represented as one move.
 *
 * The search extends while a jump exists, so a partial chain is never
 * returned: R8 forbids stopping early. A man promotes only when the completed
 * chain ends on the far row; a king never promotes.
 */
function captureChains(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
  color: Color,
  kind: Kind,
): Move[] {
  const rules = state.rules;
  const promotion = promotionRow(rules, color);
  const chains: Move[] = [];
  const path: Square[] = [];
  const captured: Square[] = [];
  const capturedSet = new Set<number>();

  const jumpsFrom = (current: Square, last: Jump | null): Jump[] => {
    const jumps =
      kind === 'man'
        ? manJumps(state.board, geometry, rules, current, color, capturedSet, from)
        : kingJumps(state.board, geometry, rules, current, color, capturedSet, from);

    if (kind === 'man' || rules.kings.mayChangeDirectionBetweenJumps) {
      return jumps;
    }
    if (last === null) {
      return jumps;
    }
    return jumps.filter(
      (jump) =>
        jump.rowDelta === last.rowDelta && jump.colDelta === last.colDelta,
    );
  };

  const visit = (current: Square, last: Jump | null): void => {
    const jumps = jumpsFrom(current, last);

    if (jumps.length === 0) {
      if (path.length > 0) {
        const promotes =
          kind === 'man' && geometry.rowOf(current) === promotion;
        chains.push(makeMove(from, path, captured, promotes));
      }
      return;
    }

    for (const jump of jumps) {
      for (const landing of jump.landings) {
        path.push(landing);
        captured.push(jump.over);
        capturedSet.add(jump.over);

        visit(landing, jump);

        capturedSet.delete(jump.over);
        captured.pop();
        path.pop();
      }
    }
  };

  visit(from, null);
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

function kindOf(piece: PieceCode): Kind | null {
  if (piece === PIECE.ivoryMan || piece === PIECE.ebonyMan) {
    return 'man';
  }
  if (piece === PIECE.ivoryKing || piece === PIECE.ebonyKing) {
    return 'king';
  }
  return null;
}

function hasCapture(
  state: GameState,
  geometry: BoardGeometry,
  from: Square,
  color: Color,
  kind: Kind,
): boolean {
  return kind === 'man'
    ? manJumpTargets(state.board, geometry, state.rules, from, color, new Set(), from).length > 0
    : kingJumps(state.board, geometry, state.rules, from, color, new Set(), from).length > 0;
}

function sideHasCapture(state: GameState, geometry: BoardGeometry, color: Color): boolean {
  for (let square = 0; square < geometry.squareCount; square += 1) {
    const from = square as Square;
    const piece = pieceAt(state.board, from);
    if (colorOf(piece) !== color) {
      continue;
    }
    const kind = kindOf(piece);
    if (kind !== null && hasCapture(state, geometry, from, color, kind)) {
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
    const kind = kindOf(piece);
    if (kind === null) {
      continue;
    }

    captures.push(...captureChains(state, geometry, square, color, kind));
    if (!anyCapture) {
      quiet.push(
        ...(kind === 'man'
          ? manQuietMoves(state, geometry, square, color)
          : kingQuietMoves(state, geometry, square)),
      );
    }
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
