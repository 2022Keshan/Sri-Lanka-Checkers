/**
 * Desktop performance measurements (M3.7).
 *
 * These are observations, not mobile-device claims. Assertions use one broad
 * time ceiling for the whole suite so results stay stable on slow machines;
 * individual operations are reported, not gated at arbitrary millisecond
 * thresholds.
 */

import { performance } from 'node:perf_hooks';
import { applyMove, undo } from '../apply';
import { createGeometry, createInitialState } from '../board';
import { legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { deserialize, serialize } from '../serialize';
import { statusOf } from '../status';
import type { GameState, Move, Square } from '../types';
import { stateFromPieces } from './fixtures';
import { perft } from './perft';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

interface Measurement {
  readonly operation: string;
  readonly iterations: number;
  readonly totalMs: number;
  readonly perOpMs: number;
}

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function idx(row: number, col: number): Square {
  return geometry.index(row, col);
}

function measure(
  operation: string,
  iterations: number,
  action: () => void,
): Measurement {
  for (let warmup = 0; warmup < Math.min(5, iterations); warmup += 1) {
    action();
  }
  const started = performance.now();
  for (let run = 0; run < iterations; run += 1) {
    action();
  }
  const totalMs = performance.now() - started;
  return { operation, iterations, totalMs, perOpMs: totalMs / iterations };
}

function fixture(pieces: Parameters<typeof stateFromPieces>[1]): GameState {
  return stateFromPieces(rules, pieces);
}

function midGame(): GameState {
  let state = createInitialState(rules);
  for (let ply = 0; ply < 24; ply += 1) {
    state = applyMove(state, legalMoves(state)[0] as Move);
  }
  return state;
}

function longGame(): GameState {
  let state = createInitialState(rules);
  let seed = 99;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  while (state.status.kind === 'active' && state.ply < 100) {
    const moves = legalMoves(state);
    if (moves.length === 0) {
      break;
    }
    state = applyMove(state, moves[Math.floor(random() * moves.length)] as Move);
  }
  return state;
}

describe('desktop performance observations', () => {
  it('measures core operations and stays within a broad ceiling', () => {
    const initial = createInitialState(rules);
    const openingMove = legalMoves(initial)[0] as Move;
    const mid = midGame();
    const long = longGame();
    const longJson = serialize(long);

    const complexCapture = fixture({
      [sq(8, 8)]: 'O',
      [sq(6, 6)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(4, 8)]: 'x',
    });
    const flyingKing = fixture({ [sq(5, 5)]: 'O' });
    const afterOpening = applyMove(initial, openingMove);

    const measurements: Measurement[] = [
      measure('initial legal move generation', 1000, () => void legalMoves(initial)),
      measure('mid-game legal move generation', 1000, () => void legalMoves(mid)),
      measure('complex multi-capture generation', 1000, () => void legalMoves(complexCapture)),
      measure('flying-king quiet generation', 1000, () => void legalMovesFrom(flyingKing, idx(5, 5))),
      measure('move application', 3000, () => void applyMove(initial, openingMove)),
      measure('undo', 3000, () => void undo(afterOpening)),
      measure('game-status evaluation', 500, () => void statusOf(initial)),
      measure('serialization', 200, () => void serialize(mid)),
      measure('deserialization', 200, () => void deserialize(serialize(mid))),
      measure('long-history serialization (100 plies)', 10, () => void serialize(long)),
      measure('long-history deserialization (100 plies)', 10, () => void deserialize(longJson)),
      measure('long-history status evaluation', 10, () => void statusOf(long)),
      measure('perft depth 3, initial position', 1, () => void perft(initial, 3)),
    ];

    const totalMs = measurements.reduce((sum, row) => sum + row.totalMs, 0);
    const lines = measurements.map(
      (row) =>
        `${row.operation}: ${row.totalMs.toFixed(2)} ms total, ` +
        `${row.perOpMs.toFixed(4)} ms/op, n=${row.iterations}`,
    );
    console.log(`[performance]\n${lines.join('\n')}\n[performance] suite total=${totalMs.toFixed(2)} ms`);

    expect(long.ply).toBeGreaterThan(20);
    expect(measurements.every((row) => row.totalMs >= 0)).toBe(true);
    expect(totalMs).toBeLessThan(30000);
  }, 60000);
});
