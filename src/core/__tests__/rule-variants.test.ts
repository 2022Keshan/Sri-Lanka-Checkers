/**
 * Rule-flag branch coverage (M3.7).
 *
 * These tests deliberately build temporary RuleSets that flip approved flags so
 * every rule-driven branch is exercised. `DEFAULT_RULES` and the approved game
 * rules are never changed; each variant exists only inside this test file.
 */

import { applyMove } from '../apply';
import {
  createGeometry,
  createInitialState,
  pieceAt,
  pieceCode,
} from '../board';
import { EngineError } from '../errors';
import { hasCaptureAvailable, legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES, type RuleSet } from '../rules';
import { statusOf } from '../status';
import { PIECE, type GameState, type Move, type Square } from '../types';
import { stateFromPieces } from './fixtures';

const geometry = createGeometry(DEFAULT_RULES);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function idx(row: number, col: number): Square {
  return geometry.index(row, col);
}

interface VariantOverrides {
  readonly pieces?: {
    readonly menMoveBackwards?: boolean;
    readonly menCaptureBackwards?: boolean;
  };
  readonly kings?: {
    readonly flying?: boolean;
    readonly mayChangeDirectionBetweenJumps?: boolean;
    readonly landsAnywhereBeyondCapture?: boolean;
  };
  readonly captures?: {
    readonly compulsory?: boolean;
  };
}

function variant(overrides: VariantOverrides): RuleSet {
  return {
    ...DEFAULT_RULES,
    pieces: { ...DEFAULT_RULES.pieces, ...overrides.pieces },
    kings: { ...DEFAULT_RULES.kings, ...overrides.kings },
    captures: { ...DEFAULT_RULES.captures, ...overrides.captures },
  } as unknown as RuleSet;
}

function position(
  rules: RuleSet,
  pieces: Parameters<typeof stateFromPieces>[1],
  turn: 'ivory' | 'ebony' = 'ivory',
): GameState {
  return stateFromPieces(rules, pieces, { turn });
}

function expectErrorCode(fn: () => unknown, code: EngineError['code']): void {
  try {
    fn();
    throw new Error(`Expected EngineError(${code}) but no error was thrown`);
  } catch (error) {
    expect(error).toBeInstanceOf(EngineError);
    expect((error as EngineError).code).toBe(code);
  }
}

describe('piece and geometry branches', () => {
  it('maps every colour and kind to its piece code', () => {
    expect(pieceCode('ivory', 'man')).toBe(PIECE.ivoryMan);
    expect(pieceCode('ivory', 'king')).toBe(PIECE.ivoryKing);
    expect(pieceCode('ebony', 'man')).toBe(PIECE.ebonyMan);
    expect(pieceCode('ebony', 'king')).toBe(PIECE.ebonyKing);
  });

  it('returns empty for an out-of-range square instead of reading undefined', () => {
    const board = createInitialState(DEFAULT_RULES).board;
    expect(pieceAt(board, 999 as Square)).toBe(PIECE.empty);
  });

  it('rejects fractional and out-of-range square indices', () => {
    expectErrorCode(() => geometry.rowOf(1.5 as Square), 'SQUARE_OUT_OF_BOUNDS');
    expectErrorCode(() => geometry.rowOf(-1 as Square), 'SQUARE_OUT_OF_BOUNDS');
    expectErrorCode(() => geometry.colOf(144 as Square), 'SQUARE_OUT_OF_BOUNDS');
  });

  it('compares moves with different path lengths without throwing', () => {
    const state = createInitialState(DEFAULT_RULES);
    const legal = legalMoves(state)[0] as Move;
    const longer: Move = {
      from: legal.from,
      path: [legal.path[0] as Square, legal.path[0] as Square],
      captures: [],
      promotes: false,
    };
    expectErrorCode(() => applyMove(state, longer), 'ILLEGAL_MOVE');
  });
});

describe('alternate men rules', () => {
  it('allows backward steps when menMoveBackwards is true', () => {
    const rules = variant({ pieces: { menMoveBackwards: true } });
    const state = position(rules, { [sq(5, 5)]: 'o' });
    const moves = legalMoves(state);

    expect(moves).toHaveLength(4);
    const destinations = moves.map((move) => geometry.name(move.path[0] as Square));
    expect(destinations).toContain(sq(4, 4));
    expect(destinations).toContain(sq(4, 6));
    expect(destinations).toContain(sq(6, 4));
    expect(destinations).toContain(sq(6, 6));
  });

  it('refuses backward captures when menCaptureBackwards is false', () => {
    const rules = variant({ pieces: { menCaptureBackwards: false } });
    // Ebony on (7,7) is behind the ivory man on (6,6).
    const state = position(rules, { [sq(6, 6)]: 'o', [sq(7, 7)]: 'x' });

    expect(hasCaptureAvailable(state)).toBe(false);
    expect(legalMoves(state).every((move) => move.captures.length === 0)).toBe(true);
  });
});

describe('alternate king rules', () => {
  it('moves one square and captures only adjacently when flying is false', () => {
    const rules = variant({ kings: { flying: false } });
    const quiet = position(rules, { [sq(5, 5)]: 'O' });
    expect(legalMoves(quiet)).toHaveLength(4);

    const distant = position(rules, { [sq(5, 5)]: 'O', [sq(2, 2)]: 'x' });
    expect(hasCaptureAvailable(distant)).toBe(false);
    expect(legalMoves(distant).every((move) => move.captures.length === 0)).toBe(true);

    const adjacent = position(rules, { [sq(5, 5)]: 'O', [sq(4, 4)]: 'x' });
    const captures = legalMoves(adjacent);
    // Landing anywhere beyond persists, so all four squares on the ray remain
    // legal even though the king itself only moves one square when quiet.
    expect(captures).toHaveLength(4);
    expect(captures.every((move) => move.captures.length === 1)).toBe(true);
    expect(new Set(captures.flatMap((move) => move.captures))).toEqual(new Set([idx(4, 4)]));
    expect(captures.map((move) => move.path[0])).toEqual([
      idx(0, 0),
      idx(1, 1),
      idx(2, 2),
      idx(3, 3),
    ]);
  });

  it('allows only the immediate landing when landsAnywhereBeyondCapture is false', () => {
    const rules = variant({ kings: { landsAnywhereBeyondCapture: false } });
    const state = position(rules, { [sq(5, 5)]: 'O', [sq(2, 2)]: 'x' });
    const moves = legalMoves(state);

    expect(moves).toHaveLength(1);
    expect((moves[0] as Move).path).toEqual([idx(1, 1)]);
  });

  it('stops the chain on the same diagonal when direction changes are disabled', () => {
    const rules = variant({ kings: { mayChangeDirectionBetweenJumps: false } });
    const state = position(rules, {
      [sq(8, 8)]: 'O',
      [sq(6, 6)]: 'x',
      [sq(3, 5)]: 'x',
    });

    const moves = legalMovesFrom(state, idx(8, 8));
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((move) => move.captures.length === 1)).toBe(true);
    expect(moves.some((move) => move.captures[0] === idx(3, 5))).toBe(false);
  });
});

describe('alternate capture and status rules', () => {
  it('keeps quiet moves when compulsory capture is disabled', () => {
    const rules = variant({ captures: { compulsory: false } });
    const state = position(rules, { f7: 'o', e8: 'x', c10: 'x', c2: 'o' });

    const moves = legalMoves(state);
    expect(moves.some((move) => move.captures.length > 0)).toBe(true);
    expect(moves.some((move) => move.captures.length === 0)).toBe(true);
  });

  it('reports an ebony win when ivory has no pieces', () => {
    const state = position(DEFAULT_RULES, { [sq(5, 5)]: 'X' }, 'ivory');
    expect(statusOf(state)).toEqual({
      kind: 'win',
      winner: 'ebony',
      reason: 'all-captured',
    });
  });
});
