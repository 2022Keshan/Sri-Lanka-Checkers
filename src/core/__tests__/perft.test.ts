/**
 * Perft references (M3.7).
 *
 * "Verified" counts below were derived independently of the implementation by
 * manual enumeration on the board:
 *
 * Initial position, depth 1: only the six row-7 ivory men can step. Five have
 * two forward targets and the edge man has one, giving 11.
 * Initial position, depth 2: every ivory step lands on row 6 and leaves row 5
 * empty, so each of the eleven row-4 ebony men keeps exactly its hand-counted
 * 11 replies. 11 x 11 = 121.
 *
 * Other positions are single-digit or low-double-digit move counts counted by
 * hand from the fixture, and are written next to each expectation.
 *
 * Depths 3 and 4 on the initial position are recorded as exploratory benchmark
 * values produced by the engine, not as independent references.
 */

import { applyMove } from '../apply';
import { createGeometry, createInitialState } from '../board';
import { legalMoves } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { statusOf } from '../status';
import { serialize } from '../serialize';
import type { GameState } from '../types';
import { stateFromPieces } from './fixtures';
import { perft, perftDivide } from './perft';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function position(
  pieces: Parameters<typeof stateFromPieces>[1],
  turn: 'ivory' | 'ebony' = 'ivory',
): GameState {
  const state = stateFromPieces(rules, pieces, { turn });
  return Object.freeze({ ...state, status: statusOf(state) });
}

function initial(): GameState {
  return createInitialState(rules);
}

describe('perft counting convention', () => {
  it('returns one node at depth zero for any state, including terminal ones', () => {
    expect(perft(initial(), 0)).toBe(1);
    const terminal = position({ [sq(0, 0)]: 'O' }, 'ebony');
    expect(terminal.status.kind).toBe('win');
    expect(perft(terminal, 0)).toBe(1);
  });

  it('returns zero at positive depth for a finished game', () => {
    const terminal = position({ [sq(0, 0)]: 'O' }, 'ebony');
    expect(perft(terminal, 1)).toBe(0);
    expect(perft(terminal, 3)).toBe(0);
  });

  it('does not mutate the input and is deterministic', () => {
    const state = initial();
    const before = serialize(state);
    const first = perft(state, 2);
    const second = perft(state, 2);
    expect(first).toBe(second);
    expect(serialize(state)).toBe(before);
  });

  it('counts a complete capture chain as one turn', () => {
    // One complete two-jump chain, so depth 1 is 1 rather than 2.
    const state = position({ [sq(8, 6)]: 'o', [sq(7, 5)]: 'x', [sq(5, 3)]: 'x' });
    expect(legalMoves(state)).toHaveLength(1);
    expect(perft(state, 1)).toBe(1);
  });
});

describe('verified reference positions', () => {
  it('standard initial position: depth 1 = 11, depth 2 = 121', () => {
    expect(perft(initial(), 1)).toBe(11);
    expect(perft(initial(), 2)).toBe(121);
  });

  it('compulsory single-chain position: depth 1 = 1, depth 2 = 0', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    expect(perft(state, 1)).toBe(1);
    expect(perft(state, 2)).toBe(0);
  });

  it('branching man-capture position: depth 1 = 2, depth 2 = 12', () => {
    // Each branch captures one diagonal pair and leaves the other pair plus the
    // top-row man: three ebony men, each with two forward steps, so six replies
    // per branch. 2 x 6 = 12.
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 3)]: 'x',
      [sq(7, 7)]: 'x',
      [sq(9, 9)]: 'x',
      [sq(0, 10)]: 'x',
    });
    expect(perft(state, 1)).toBe(2);
    expect(perft(state, 2)).toBe(12);
  });

  it('flying-king capture position: depth 1 = 2, depth 2 = 4', () => {
    // Two landings beyond the captured man; the remaining ebony man then has
    // two forward steps in each child.
    const state = position({
      [sq(5, 5)]: 'O',
      [sq(2, 2)]: 'x',
      [sq(1, 3)]: 'x',
    });
    expect(perft(state, 1)).toBe(2);
    expect(perft(state, 2)).toBe(4);
  });

  it('mixed man-and-king capture position: depth 1 = 3', () => {
    // King has two landings beyond (2,2); man has one capture over (9,3).
    const state = position({
      [sq(5, 5)]: 'O',
      [sq(2, 2)]: 'x',
      [sq(10, 2)]: 'o',
      [sq(9, 3)]: 'x',
    });
    expect(perft(state, 1)).toBe(3);
  });

  it('terminal position: depth 1 = 0', () => {
    const state = position({ [sq(0, 0)]: 'O' }, 'ebony');
    expect(perft(state, 1)).toBe(0);
  });
});

describe('exploratory deeper perft', () => {
  it('records deterministic engine counts at depths 3 and 4 (not independent references)', () => {
    const depth3 = perft(initial(), 3);
    const depth4 = perft(initial(), 4);
    console.log(`[perft] initial depth3=${depth3} depth4=${depth4}`);
    expect(depth3).toBeGreaterThan(121);
    expect(depth4).toBeGreaterThan(depth3);
    expect(perft(initial(), 3)).toBe(depth3);
  });

  it('splits depth 2 by move for manual inspection', () => {
    const divide = perftDivide(initial(), 2);
    expect(divide).toHaveLength(11);
    expect(divide.reduce((sum, row) => sum + row.nodes, 0)).toBe(121);
    expect(divide.every((row) => row.nodes === 11)).toBe(true);
  });

  it('keeps every generated move applicable through the engine', () => {
    const state = initial();
    for (const move of legalMoves(state)) {
      expect(() => applyMove(state, move)).not.toThrow();
    }
  });
});
