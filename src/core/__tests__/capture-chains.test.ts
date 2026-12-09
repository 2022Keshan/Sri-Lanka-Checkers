import { createGeometry } from '../board';
import { hasCaptureAvailable, legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import type { Color, GameState, Move } from '../types';
import { emptyFixture, stateFromFixture } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

type Cell = 'o' | 'O' | 'x' | 'X';

interface Options {
  readonly turn?: Color;
}

/** Algebraic name of a row/column pair, so tests can reason in geometry. */
function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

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

function path(move: Move): string[] {
  return move.path.map((square) => geometry.name(square));
}

function captured(move: Move): string[] {
  return move.captures.map((square) => geometry.name(square));
}

describe('capture chains', () => {
  it('plays a two-jump chain as one move', () => {
    // Ivory man f7 jumps e8 to d9, then c10 to b11.
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual(['d9', 'b11']);
    expect(captured(moves[0] as Move)).toEqual(['e8', 'c10']);
    expect(moves[0]?.promotes).toBe(false);
  });

  it('plays a three-jump chain with two direction changes', () => {
    // (8,4) -> over (7,3) to (6,2) -> over (5,3) to (4,4) -> over (3,5) to (2,6)
    const state = position({
      [sq(8, 4)]: 'o',
      [sq(7, 3)]: 'x',
      [sq(5, 3)]: 'x',
      [sq(3, 5)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(6, 2), sq(4, 4), sq(2, 6)]);
    expect(captured(moves[0] as Move)).toEqual([sq(7, 3), sq(5, 3), sq(3, 5)]);
  });

  it('runs a chain for ebony after the same rules', () => {
    // Ebony man (3,5) jumps (4,6) to (5,7), then (6,8) to (7,9).
    const state = position(
      {
        [sq(3, 5)]: 'x',
        [sq(4, 6)]: 'o',
        [sq(6, 8)]: 'o',
      },
      { turn: 'ebony' },
    );
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(5, 7), sq(7, 9)]);
    expect(captured(moves[0] as Move)).toEqual([sq(4, 6), sq(6, 8)]);
  });

  it('never offers the first jump of a chain as a stopping point', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toHaveLength(2);
    expect(moves.some((move) => path(move).length === 1)).toBe(false);
  });

  it('keeps a captured piece on the board and blocks jumping it twice', () => {
    // (8,8) over (7,7) to (6,6), then over (5,5) to (4,4). Going back over
    // (5,5) would capture it twice and is forbidden.
    const state = position({
      [sq(8, 8)]: 'o',
      [sq(7, 7)]: 'x',
      [sq(5, 5)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(6, 6), sq(4, 4)]);
    expect(captured(moves[0] as Move)).toEqual([sq(7, 7), sq(5, 5)]);
  });

  it('may return to its vacated starting square during a chain', () => {
    const origin = geometry.index(6, 6);
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(3, 7)]: 'x',
      [sq(5, 7)]: 'x',
    });

    const moves = legalMoves(state);
    // The four enemies can be taken clockwise or anticlockwise, so both
    // complete chains exist and both finish back on the now-empty origin.
    expect(moves).toHaveLength(2);
    expect(moves.every((move) => move.from === origin)).toBe(true);

    const clockwise = moves.filter((move) => path(move)[0] === sq(4, 4));
    expect(clockwise).toHaveLength(1);
    const move = clockwise[0] as Move;

    expect(path(move)).toEqual([sq(4, 4), sq(2, 6), sq(4, 8), sq(6, 6)]);
    expect(captured(move)).toEqual([sq(5, 5), sq(3, 5), sq(3, 7), sq(5, 7)]);
    expect(path(move).at(-1)).toBe(geometry.name(origin));
  });

  it('offers both complete branches when a chain can fork', () => {
    // From (6,6) the man can go up-left or down-right, each with a second jump.
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 3)]: 'x',
      [sq(7, 7)]: 'x',
      [sq(9, 9)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(2);
    const firsts = moves.map((move) => path(move)[0]).sort();
    expect(firsts).toEqual([sq(4, 4), sq(8, 8)]);
    expect(moves.every((move) => path(move).length === 2)).toBe(true);
  });

  it('stops when the next landing is occupied', () => {
    // Second landing would be (0,2), occupied by ivory's own piece. That piece
    // also has its own capture, so compare only the chain from (4,6).
    const state = position({
      [sq(4, 6)]: 'o',
      [sq(3, 5)]: 'x',
      [sq(1, 3)]: 'x',
      [sq(0, 2)]: 'o',
    });
    const from = geometry.index(4, 6);
    const moves = legalMoves(state).filter((move) => move.from === from);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(2, 4)]);
    expect(captured(moves[0] as Move)).toEqual([sq(3, 5)]);
  });

  it('stops when the next landing would leave the board', () => {
    // From (2,4) over (1,3) lands (0,2); forward from row 0 is off-board.
    const state = position({
      [sq(2, 4)]: 'o',
      [sq(1, 3)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(0, 2)]);
  });

  it('refuses to capture an empty square or a friendly piece mid-chain', () => {
    // After the first jump the only diagonal continuation holds an ivory man.
    const state = position({
      [sq(4, 6)]: 'o',
      [sq(3, 5)]: 'x',
      [sq(1, 3)]: 'o',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(captured(moves[0] as Move)).toEqual([sq(3, 5)]);
  });
});

describe('promotion timing', () => {
  it('promotes only when the completed chain ends on the far row', () => {
    // (4,6) over (3,5) to (2,4), over (1,3) to (0,2).
    const state = position({
      [sq(4, 6)]: 'o',
      [sq(3, 5)]: 'x',
      [sq(1, 3)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(2, 4), sq(0, 2)]);
    expect(moves[0]?.promotes).toBe(true);
  });

  it('does not promote when the chain reaches the far row and continues away', () => {
    // (2,4) over (1,3) to (0,2), then backwards over (1,1) to (2,0).
    const state = position({
      [sq(2, 4)]: 'o',
      [sq(1, 3)]: 'x',
      [sq(1, 1)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(0, 2), sq(2, 0)]);
    expect(captured(moves[0] as Move)).toEqual([sq(1, 3), sq(1, 1)]);
    expect(moves[0]?.promotes).toBe(false);
  });

  it('does not promote a chain that ends short of the far row', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    expect(legalMoves(state)[0]?.promotes).toBe(false);
  });

  it('promotes ebony on the opposite back row', () => {
    // (7,5) over (8,6) to (9,7), over (10,8) to (11,9).
    const state = position(
      {
        [sq(7, 5)]: 'x',
        [sq(8, 6)]: 'o',
        [sq(10, 8)]: 'o',
      },
      { turn: 'ebony' },
    );
    const moves = legalMoves(state);
    expect(moves).toHaveLength(1);
    expect(path(moves[0] as Move)).toEqual([sq(9, 7), sq(11, 9)]);
    expect(moves[0]?.promotes).toBe(true);
  });
});

describe('compulsory capture with chains', () => {
  it('suppresses quiet moves elsewhere when a chain is available', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x', c2: 'o' });
    expect(hasCaptureAvailable(state)).toBe(true);
    expect(legalMoves(state)).toHaveLength(1);
    expect(legalMovesFrom(state, geometry.parse('c2'))).toEqual([]);
  });

  it('does not let a chain start from a square without a capture', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x', c2: 'o' });
    expect(legalMovesFrom(state, geometry.parse('c2'))).toEqual([]);
  });

  it('stays deterministic and immutable across calls', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x' });
    const before = state.board.slice();
    const first = legalMoves(state);
    const second = legalMoves(state);
    expect(first).toEqual(second);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first[0])).toBe(true);
    expect(state.board).toEqual(before);
  });
});
