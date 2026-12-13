/**
 * Deterministic simulated games and invariant checks (M3.7).
 *
 * Move choice uses a seeded mulberry32 generator, so every run is identical.
 * Simulations are bounded by MAX_PLIES and by the fixed number of seeds.
 */

import { applyMove, undo } from '../apply';
import { createGeometry, createInitialState, pieceAt } from '../board';
import { EngineError } from '../errors';
import { legalMoves } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { deserialize, serialize } from '../serialize';
import { statusOf } from '../status';
import { PIECE, type GameState, type Move, type PieceCode, type Square } from '../types';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);
const MAX_PLIES = 160;
const SEEDS = [1, 7, 42, 2026] as const;

interface SimulationResult {
  readonly seed: number;
  readonly plies: number;
  readonly positions: number;
  readonly ended: string;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function countColor(state: GameState, color: 'ivory' | 'ebony'): number {
  return state.board.filter((piece) => {
    if (color === 'ivory') {
      return piece === PIECE.ivoryMan || piece === PIECE.ivoryKing;
    }
    return piece === PIECE.ebonyMan || piece === PIECE.ebonyKing;
  }).length;
}

function countKings(state: GameState, color: 'ivory' | 'ebony'): number {
  return state.board.filter((piece) =>
    color === 'ivory' ? piece === PIECE.ivoryKing : piece === PIECE.ebonyKing,
  ).length;
}

const VALID_PIECES = new Set<PieceCode>([
  PIECE.empty,
  PIECE.ivoryMan,
  PIECE.ivoryKing,
  PIECE.ebonyMan,
  PIECE.ebonyKing,
]);

function assertBoardInvariants(state: GameState): void {
  expect(state.board).toHaveLength(geometry.squareCount);

  for (let index = 0; index < state.board.length; index += 1) {
    const piece = state.board[index] as PieceCode;
    expect(VALID_PIECES.has(piece)).toBe(true);
    if (!geometry.isPlayable(index as Square)) {
      expect(piece).toBe(PIECE.empty);
    }
  }

  expect(countColor(state, 'ivory')).toBeLessThanOrEqual(30);
  expect(countColor(state, 'ebony')).toBeLessThanOrEqual(30);
  expect(countColor(state, 'ivory') + state.captured.ebony).toBe(30);
  expect(countColor(state, 'ebony') + state.captured.ivory).toBe(30);
  expect(state.status).toEqual(statusOf(state));
}

function simulate(seed: number): SimulationResult {
  const random = mulberry32(seed);
  let state = createInitialState(rules);
  let plies = 0;
  let positions = 1;

  assertBoardInvariants(state);

  while (state.status.kind === 'active' && plies < MAX_PLIES) {
    const moves = legalMoves(state);
    expect(moves.length).toBeGreaterThan(0);

    // Every generated move must be accepted by the authoritative engine.
    for (const candidate of moves) {
      expect(() => applyMove(state, candidate)).not.toThrow();
    }

    const move = moves[Math.floor(random() * moves.length)] as Move;
    const movingPiece = pieceAt(state.board, move.from);
    const isManMove =
      movingPiece === PIECE.ivoryMan || movingPiece === PIECE.ebonyMan;
    const previousTurn = state.turn;
    const previousPly = state.ply;
    const previousQuiet = state.quietPlies;
    const beforeJson = serialize(state);
    const kingsBefore = {
      ivory: countKings(state, 'ivory'),
      ebony: countKings(state, 'ebony'),
    };

    const next = applyMove(state, move);

    expect(state.turn).toBe(previousTurn);
    expect(next.turn).not.toBe(previousTurn);
    expect(next.ply).toBe(previousPly + 1);
    expect(next.quietPlies).toBe(
      move.captures.length > 0 || isManMove ? 0 : previousQuiet + 1,
    );
    expect(next.captured[previousTurn]).toBe(
      state.captured[previousTurn] + move.captures.length,
    );
    expect(serialize(state)).toBe(beforeJson);

    // Undo must restore the previous position exactly.
    expect(serialize(undo(next))).toBe(beforeJson);

    if (move.promotes) {
      expect(isManMove).toBe(true);
      const destination = move.path[move.path.length - 1] as Square;
      const lastRow = previousTurn === 'ivory' ? 0 : geometry.size - 1;
      expect(geometry.rowOf(destination)).toBe(lastRow);
      expect(pieceAt(next.board, destination)).toBe(
        previousTurn === 'ivory' ? PIECE.ivoryKing : PIECE.ebonyKing,
      );
    } else {
      // A non-promoting move never creates a king, though it may capture one.
      expect(countKings(next, 'ivory')).toBeLessThanOrEqual(kingsBefore.ivory);
      expect(countKings(next, 'ebony')).toBeLessThanOrEqual(kingsBefore.ebony);
      expect(countKings(next, 'ivory')).toBeGreaterThanOrEqual(0);
      expect(countKings(next, 'ebony')).toBeGreaterThanOrEqual(0);
    }

    assertBoardInvariants(next);

    if (positions % 10 === 0) {
      const json = serialize(next);
      const restored = deserialize(json);
      expect(serialize(restored)).toBe(json);
      expect(legalMoves(restored)).toEqual(legalMoves(next));
    }

    if (next.status.kind !== 'active') {
      const replies = legalMoves(next);
      if (replies.length > 0) {
        try {
          applyMove(next, replies[0] as Move);
          throw new Error('applyMove accepted a move after game over');
        } catch (error) {
          expect(error).toBeInstanceOf(EngineError);
          expect((error as EngineError).code).toBe('GAME_OVER');
        }
      }
    }

    state = next;
    plies += 1;
    positions += 1;
  }

  return { seed, plies, positions, ended: state.status.kind };
}

describe('deterministic simulation', () => {
  it('runs bounded seeded games and holds every invariant', () => {
    const results = SEEDS.map(simulate);
    const turns = results.reduce((sum, game) => sum + game.plies, 0);
    const positions = results.reduce((sum, game) => sum + game.positions, 0);

    console.log(
      `[simulation] games=${results.length} turns=${turns} positions=${positions} ` +
        `endings=${results.map((game) => `${game.seed}:${game.ended}`).join(',')}`,
    );

    for (const game of results) {
      expect(game.plies).toBeGreaterThan(20);
      expect(game.plies).toBeLessThanOrEqual(MAX_PLIES);
      expect(game.positions).toBe(game.plies + 1);
    }
    expect(turns).toBeGreaterThan(SEEDS.length * 20);
  });

  it('produces identical results for the same seed', () => {
    expect(simulate(42)).toEqual(simulate(42));
  });

  it('keeps histories bounded and fully undoable at the end of a game', () => {
    const result = simulate(7);
    expect(result.positions).toBeGreaterThan(1);
  });
});
