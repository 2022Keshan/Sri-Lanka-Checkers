import { applyMove, legalMoves, colorOf, isKing, type GameState, type Move } from '@core/index';

export const levels = ['Easy', 'Medium', 'Hard', 'Expert'] as const;
export type Difficulty = (typeof levels)[number];
export const limits = {
  Easy: { depth: 0, nodes: 0, ms: 0 },
  Medium: { depth: 2, nodes: 350, ms: 250 },
  Hard: { depth: 4, nodes: 2500, ms: 850 },
  Expert: { depth: 7, nodes: 12000, ms: 2000 },
} as const;
export function isDifficulty(value: unknown): value is Difficulty {
  return levels.some((level) => level === value);
}

const WIN = 100000;
export function evaluate(state: GameState, distance = 0) {
  const { status, turn, board } = state;
  if (status.kind === 'draw') return 0;
  if (status.kind === 'win') return (status.winner === turn ? 1 : -1) * (WIN - distance);
  const size = state.rules.board.size;
  let score = 0;
  for (let i = 0; i < board.length; i++) {
    const piece = board[i]!;
    const side = colorOf(piece);
    if (!side) continue;
    const row = Math.floor(i / size),
      col = i % size;
    const advance = side === 'ebony' ? row : size - 1 - row;
    const centre = Math.min(row, col, size - 1 - row, size - 1 - col);
    const value = isKing(piece)
      ? 320 + centre * 4
      : 100 + advance * 3 + centre + (advance === 0 ? 6 : 0);
    score += side === turn ? value : -value;
  }
  return score;
}
function priority(move: Move) {
  return move.captures.length * 10 + Number(move.promotes) * 6;
}
function ordered(moves: readonly Move[]) {
  return [...moves].sort((a, b) => priority(b) - priority(a));
}

// Each search edge is a complete engine turn, including every jump.
// Yield before expanding an edge so cancellation never commits a partial line.
function* search(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  extra: number,
): Generator<void, number> {
  if (state.status.kind !== 'active') return evaluate(state, ply);
  if (depth <= 0 && extra === 0) return evaluate(state, ply);
  const moves = ordered(legalMoves(state));
  if (!moves.length || (depth <= 0 && !moves[0]!.captures.length)) return evaluate(state, ply);
  let best = -Infinity;
  for (const move of moves) {
    yield;
    const child = applyMove(state, move);
    const value = -(yield* search(
      child,
      depth - 1,
      -beta,
      -alpha,
      ply + 1,
      depth <= 0 ? extra - 1 : extra,
    ));
    best = Math.max(best, value);
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}

function* iteration(
  state: GameState,
  moves: Move[],
  depth: number,
  extra: number,
): Generator<void, { move: Move; score: number }> {
  let best = moves[0]!,
    score = -Infinity;
  for (const move of moves) {
    yield;
    const child = applyMove(state, move);
    const value = -(yield* search(child, depth - 1, -Infinity, -score, 1, extra));
    if (value > score) {
      score = value;
      best = move;
    }
    if (score === WIN - 1) break;
  }
  return { move: best, score };
}

export interface SearchOptions {
  maxNodes?: number;
  report?: (nodes: number, depth: number, exhausted: boolean) => void;
  cancelled?: () => boolean;
  random?: () => number;
  now?: () => number;
  pause?: () => Promise<void>;
}
export async function chooseMove(
  state: GameState,
  level: Difficulty,
  options: SearchOptions = {},
): Promise<Move | null> {
  const {
    cancelled = () => false,
    random = Math.random,
    now = Date.now,
    pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
  } = options;
  if (cancelled() || state.status.kind !== 'active') return null;
  const budget = limits[level];
  let slice = now();
  const deadline = slice + budget.ms;
  const moves = ordered(legalMoves(state));
  if (moves.length <= 1) return moves[0] ?? null;
  if (level === 'Easy') {
    // Every legal turn retains a ticket, even when a promotion is available.
    const minimum = Math.min(...moves.map((m) => m.captures.length));
    const weights = moves.map((m) => 1 + Number(m.promotes) * 2 + m.captures.length - minimum);
    let ticket = random() * weights.reduce((a, b) => a + b, 0);
    return moves.find((_, i) => (ticket -= weights[i]!) < 0) ?? moves[0]!;
  }
  // Discard the real undo history for simulations only. No engine data is mutated.
  const root: GameState = { ...state, history: [] };
  let best = moves[0]!,
    nodes = 0,
    completed = 0;
  function finish(exhausted: boolean) {
    options.report?.(nodes, completed, exhausted);
    return best;
  }
  const extra = level === 'Expert' ? 3 : level === 'Hard' ? 1 : 0;
  for (let depth = 1; depth <= budget.depth; depth++) {
    const pass = iteration(root, moves, depth, extra);
    for (;;) {
      if (cancelled()) return null;
      if (nodes >= Math.min(options.maxNodes ?? budget.nodes, budget.nodes) || now() >= deadline)
        return finish(true);
      if (now() - slice >= 7) {
        await pause();
        slice = now();
        continue;
      }
      const result = pass.next();
      if (result.done) {
        completed = depth;
        best = result.value.move;
        if (result.value.score >= WIN - 1) return finish(false);
        moves.splice(moves.indexOf(best), 1);
        moves.unshift(best);
        break;
      }
      nodes++;
    }
  }
  return finish(false);
}
