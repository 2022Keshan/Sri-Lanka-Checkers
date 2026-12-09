import { createGeometry, createInitialState } from '../board';
import { generateMoves, hasCaptureAvailable, legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import type { Color, GameState, Move } from '../types';
import { emptyFixture, stateFromFixture } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

type Cell = 'o' | 'O' | 'x' | 'X';

interface Options {
  readonly turn?: Color;
}

/**
 * Build a state from a sparse map of algebraic square -> piece character.
 * Everything else is empty, which keeps each test to the squares it needs.
 */
function position(pieces: Readonly<Record<string, Cell>>, options: Options = {}): GameState {
  const lines = emptyFixture(rules);
  const grid = lines.map((line) => line.split(''));

  for (const [name, cell] of Object.entries(pieces)) {
    const square = geometry.parse(name);
    const row = grid[geometry.rowOf(square)];
    if (row === undefined) {
      throw new Error(`bad fixture row for ${name}`);
    }
    row[geometry.colOf(square)] = cell;
  }

  return stateFromFixture(rules, grid.map((row) => row.join('')), options);
}

/** Stable readable key: from:landing[:captured]. */
function key(move: Move): string {
  const captured = move.captures.map((square) => geometry.name(square)).join('+');
  const landing = move.path.map((square) => geometry.name(square)).join('+');
  return captured === '' ? `${geometry.name(move.from)}:${landing}` : `${geometry.name(move.from)}:${landing}:${captured}`;
}

function keys(moves: readonly Move[]): string[] {
  return moves.map(key).sort();
}

describe('man quiet moves', () => {
  it('moves ivory one square forward on both diagonals', () => {
    const state = position({ f7: 'o' });
    expect(keys(legalMoves(state))).toEqual(['f7:e8', 'f7:g8']);
  });

  it('moves ebony the other way', () => {
    const state = position({ f7: 'x' }, { turn: 'ebony' });
    expect(keys(legalMoves(state))).toEqual(['f7:e6', 'f7:g6']);
  });

  it('never steps backwards for either side', () => {
    const ivory = keys(legalMoves(position({ f7: 'o' })));
    const ebony = keys(legalMoves(position({ f7: 'x' }, { turn: 'ebony' })));
    expect(ivory.every((move) => !move.includes('d6') && !move.includes('h6'))).toBe(true);
    expect(ebony.every((move) => !move.includes('d8') && !move.includes('h8'))).toBe(true);
  });

  it('stops at the board edge', () => {
    const state = position({ a4: 'o' });
    expect(keys(legalMoves(state))).toEqual(['a4:b5']);
  });

  it('cannot land on an occupied square', () => {
    const state = position({ f7: 'o', e8: 'o' });
    const moves = keys(legalMoves(state));
    expect(moves).not.toContain('f7:e8');
    expect(moves).toContain('f7:g8');
    expect(legalMoves(state).every((move) => move.captures.length === 0)).toBe(true);
  });

  it('cannot step onto an enemy piece when no capture is available', () => {
    // e8 is blocked for a landing by d9, so the enemy also blocks the step.
    const state = position({ f7: 'o', e8: 'x', d9: 'o' });
    expect(keys(legalMoves(state))).toEqual(['d9:c10', 'd9:e10', 'f7:g8']);
  });
});

describe('initial position', () => {
  it('offers exactly the eleven ivory opening steps', () => {
    const state = createInitialState(rules);
    const moves = legalMoves(state);
    expect(moves).toHaveLength(11);
    expect(moves.every((move) => move.captures.length === 0)).toBe(true);
    expect(moves.every((move) => move.from >= 84 && move.from <= 143)).toBe(true);
    for (const move of moves) {
      for (const square of move.path) {
        expect(geometry.isPlayable(square)).toBe(true);
      }
    }
  });
});

describe('man captures', () => {
  it('captures forwards', () => {
    const state = position({ f7: 'o', e8: 'x' });
    expect(keys(legalMoves(state))).toEqual(['f7:d9:e8']);
  });

  it('captures backwards', () => {
    const state = position({ f7: 'o', g6: 'x' });
    expect(keys(legalMoves(state))).toEqual(['f7:h5:g6']);
  });

  it('captures in both directions from one square', () => {
    const state = position({ f7: 'o', e8: 'x', g6: 'x' });
    expect(keys(legalMoves(state))).toEqual(['f7:d9:e8', 'f7:h5:g6']);
  });

  it('captures backwards as ebony too', () => {
    const state = position({ f7: 'x', e6: 'o', g8: 'o' }, { turn: 'ebony' });
    expect(keys(legalMoves(state))).toEqual(['f7:d5:e6', 'f7:h9:g8']);
  });

  it('may capture a king like any enemy piece', () => {
    const state = position({ f7: 'o', e8: 'X' });
    expect(keys(legalMoves(state))).toEqual(['f7:d9:e8']);
  });

  it('never captures a friendly piece', () => {
    const state = position({ f7: 'o', e8: 'o', g6: 'o' });
    expect(legalMoves(state).every((move) => move.captures.length === 0)).toBe(true);
    expect(hasCaptureAvailable(state)).toBe(false);
  });

  it('needs an empty landing square inside the board', () => {
    // Ebony man on j11; an ivory man on k12 would be jumped off the board.
    const state = position({ j11: 'x', k12: 'o' }, { turn: 'ebony' });
    const moves = legalMoves(state);
    expect(moves.every((move) => move.captures.length === 0)).toBe(true);
    expect(keys(moves)).toEqual(['j11:i10', 'j11:k10']);
  });

  it('cannot land on a friendly piece beyond the enemy', () => {
    const state = position({ f7: 'o', e8: 'x', d9: 'o' });
    expect(keys(legalMoves(state))).toEqual(['d9:c10', 'd9:e10', 'f7:g8']);
  });

  it('completes a chain instead of stopping after the first jump', () => {
    // f7 jumps e8 to d9, and must continue over c10 to b11 (R8).
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    expect(hasCaptureAvailable(state)).toBe(true);
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(keys(moves)).toEqual(['f7:d9+b11:e8+c10']);
  });
});

describe('compulsory capture', () => {
  it('suppresses quiet moves when a capture exists', () => {
    const state = position({ f7: 'o', e8: 'x' });
    expect(keys(legalMoves(state))).toEqual(['f7:d9:e8']);
  });

  it('suppresses quiet moves by every piece, not just the capturer', () => {
    const state = position({ f7: 'o', e8: 'x', c2: 'o' });
    expect(keys(legalMoves(state))).toEqual(['f7:d9:e8']);
    expect(legalMovesFrom(state, geometry.parse('c2'))).toEqual([]);
    expect(legalMovesFrom(state, geometry.parse('f7'))).toHaveLength(1);
  });

  it('keeps captures from different pieces and drops all steps', () => {
    const state = position({ f7: 'o', e8: 'x', b3: 'o', c4: 'x' });

    // b3 can jump c4 backwards? c4 is forward for ivory, landing d5 is empty.
    expect(keys(legalMoves(state))).toEqual(['b3:d5:c4', 'f7:d9:e8']);
  });

  it('applies to ebony as well', () => {
    const state = position({ f7: 'x', e6: 'o', c8: 'x' }, { turn: 'ebony' });
    expect(keys(legalMoves(state))).toEqual(['f7:d5:e6']);
    expect(legalMovesFrom(state, geometry.parse('c8'))).toEqual([]);
  });

  it('returns quiet moves when no capture exists', () => {
    const state = position({ f7: 'o', e8: 'o' });
    const moves = legalMoves(state);
    expect(keys(moves)).toContain('f7:g8');
    expect(moves.every((move) => move.captures.length === 0)).toBe(true);
    expect(hasCaptureAvailable(state)).toBe(false);
  });

  it('only exists for the side to move', () => {
    // Ebony could capture f7 if it were its turn, but its landing for ivory is
    // blocked, so ivory has no capture and keeps its quiet moves.
    const state = position({ f7: 'o', e8: 'x', d9: 'o' });
    expect(hasCaptureAvailable(state)).toBe(false);
    expect(keys(legalMoves(state))).toContain('f7:g8');
  });
});

describe('promotion flag', () => {
  it('marks a quiet step that ends on the far row', () => {
    const state = position({ b11: 'o' });
    const moves = legalMoves(state);
    expect(keys(moves)).toEqual(['b11:a12', 'b11:c12']);
    expect(moves.every((move) => move.promotes)).toBe(true);
  });

  it('marks only the step that reaches the far row', () => {
    const state = position({ c10: 'o' });
    const moves = legalMoves(state);
    expect(keys(moves)).toEqual(['c10:b11', 'c10:d11']);
    expect(moves.every((move) => move.promotes)).toBe(false);
  });

  it('marks an ebony step onto rank 1', () => {
    const state = position({ k2: 'x' }, { turn: 'ebony' });
    const moves = legalMoves(state);
    expect(keys(moves)).toEqual(['k2:j1', 'k2:l1']);
    expect(moves.every((move) => move.promotes)).toBe(true);
  });

  it('marks a capture that ends on the far row', () => {
    const state = position({ c10: 'o', b11: 'x' });
    const moves = legalMoves(state);
    expect(keys(moves)).toEqual(['c10:a12:b11']);
    expect(moves[0]?.promotes).toBe(true);
  });
});

describe('generator contract', () => {
  it('generates only for the side to move', () => {
    const state = position({ f7: 'o', c2: 'x' }, { turn: 'ivory' });
    expect(legalMoves(state).every((move) => geometry.name(move.from).startsWith('f'))).toBe(true);
  });

  it('sorts moves deterministically by origin then landing', () => {
    const state = position({ c2: 'o', f7: 'o' });
    const froms = legalMoves(state).map((move) => move.from);
    expect(froms).toEqual([...froms].sort((a, b) => a - b));
  });

  it('freezes the move list and never mutates the state', () => {
    const state = position({ f7: 'o' });
    const before = state.board.slice();
    const moves = legalMoves(state);
    expect(Object.isFrozen(moves)).toBe(true);
    expect(Object.isFrozen(moves[0])).toBe(true);
    expect(state.board).toEqual(before);
  });

  it('agrees between legalMoves and legalMovesFrom', () => {
    const state = position({ f7: 'o', c2: 'o' });
    const all = keys(legalMoves(state));
    expect(keys(generateMoves(state))).toEqual(all);
    const fromF7 = keys(legalMovesFrom(state, geometry.parse('f7')));
    const fromC2 = keys(legalMovesFrom(state, geometry.parse('c2')));
    expect([...fromF7, ...fromC2].sort()).toEqual(all);
  });

  it('reports captures for the compulsory check', () => {
    expect(hasCaptureAvailable(position({ f7: 'o', e8: 'x' }))).toBe(true);
    expect(hasCaptureAvailable(position({ f7: 'o' }))).toBe(false);
  });
});
