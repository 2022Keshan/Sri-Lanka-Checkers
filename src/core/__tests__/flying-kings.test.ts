import { createGeometry } from '../board';
import { hasCaptureAvailable, legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import type { GameState, Move } from '../types';
import { stateFromPieces } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function position(
  pieces: Parameters<typeof stateFromPieces>[1],
  turn: 'ivory' | 'ebony' = 'ivory',
): GameState {
  return stateFromPieces(rules, pieces, { turn });
}

function paths(moves: readonly Move[]): string[][] {
  return moves.map((move) => move.path.map((square) => geometry.name(square)));
}

function captures(moves: readonly Move[]): string[][] {
  return moves.map((move) => move.captures.map((square) => geometry.name(square)));
}

function fromSquare(state: GameState, row: number, col: number): readonly Move[] {
  return legalMovesFrom(state, geometry.index(row, col));
}

function withCaptureCount(moves: readonly Move[], count: number): Move[] {
  return moves.filter((move) => move.captures.length === count);
}

describe('king quiet movement', () => {
  it('slides any number of empty squares along all four diagonals', () => {
    const state = position({ [sq(5, 5)]: 'O' });
    const moves = fromSquare(state, 5, 5);
    expect(moves).toHaveLength(21);
    expect(moves.every((move) => move.path.length === 1 && move.captures.length === 0)).toBe(true);

    const destinations = paths(moves).flat();
    expect(destinations).toContain(sq(0, 0));
    expect(destinations).toContain(sq(0, 10));
    expect(destinations).toContain(sq(10, 0));
    expect(destinations).toContain(sq(11, 11));
  });

  it('stops at the board edge', () => {
    const state = position({ [sq(0, 0)]: 'O' });
    const moves = fromSquare(state, 0, 0);
    expect(moves).toHaveLength(11);
    expect(paths(moves).flat()).toContain(sq(11, 11));
  });

  it('stops at a friendly piece and never lands on it', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(3, 3)]: 'o' });
    const moves = fromSquare(state, 5, 5);
    expect(moves).toHaveLength(17);
    const destinations = paths(moves).flat();
    expect(destinations).toContain(sq(4, 4));
    expect(destinations).not.toContain(sq(3, 3));
    expect(destinations).not.toContain(sq(2, 2));
  });

  it('is blocked by an enemy too, because the capture becomes compulsory', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'x' });
    const moves = fromSquare(state, 5, 5);
    expect(moves.every((move) => move.captures.length === 1)).toBe(true);
    expect(hasCaptureAvailable(state)).toBe(true);
  });
});

describe('king captures', () => {
  it('captures an enemy at a distance', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(1, 1)]: 'x' });
    const moves = fromSquare(state, 5, 5);
    expect(moves).toHaveLength(1);
    expect(paths(moves)).toEqual([[sq(0, 0)]]);
    expect(captures(moves)).toEqual([[sq(1, 1)]]);
  });

  it('offers every empty landing square beyond the captured piece', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'x' });
    const moves = fromSquare(state, 5, 5);
    expect(paths(moves)).toEqual([[sq(0, 0)], [sq(1, 1)]]);
    expect(captures(moves)).toEqual([[sq(2, 2)], [sq(2, 2)]]);
  });

  it('never offers an occupied square beyond the enemy as a landing', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'x', [sq(0, 0)]: 'o' });
    const moves = fromSquare(state, 5, 5);
    expect(paths(moves)).toEqual([[sq(1, 1)]]);
  });

  it('does not capture through a friendly piece', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'o', [sq(1, 1)]: 'x' });
    expect(fromSquare(state, 5, 5).every((move) => move.captures.length === 0)).toBe(true);
  });

  it('does not promote when it lands on the far row', () => {
    const state = position({ [sq(2, 2)]: 'O', [sq(1, 1)]: 'x' });
    const moves = fromSquare(state, 2, 2);
    expect(moves).toHaveLength(1);
    expect(moves[0]?.promotes).toBe(false);
  });
});

describe('king capture chains', () => {
  it('chains two jumps with a direction change', () => {
    const state = position({
      [sq(8, 8)]: 'O',
      [sq(6, 6)]: 'x',
      [sq(3, 5)]: 'x',
    });
    const moves = fromSquare(state, 8, 8);

    const chained = withCaptureCount(moves, 2);
    expect(chained).toHaveLength(3);
    expect(paths(chained)).toEqual([
      [sq(4, 4), sq(0, 8)],
      [sq(4, 4), sq(1, 7)],
      [sq(4, 4), sq(2, 6)],
    ]);
    for (const move of chained) {
      expect(captures([move])).toEqual([[sq(6, 6), sq(3, 5)]]);
    }

    // Landing on (4,4) is not offered as an early one-capture stop.
    expect(paths(moves)).not.toContainEqual([sq(4, 4)]);
  });

  it('chains three jumps with further direction changes', () => {
    const state = position({
      [sq(8, 8)]: 'O',
      [sq(6, 6)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(4, 8)]: 'x',
    });
    const moves = fromSquare(state, 8, 8);

    const chained = withCaptureCount(moves, 3);
    expect(chained).toHaveLength(3);
    expect(paths(chained)).toEqual([
      [sq(4, 4), sq(2, 6), sq(5, 9)],
      [sq(4, 4), sq(2, 6), sq(6, 10)],
      [sq(4, 4), sq(2, 6), sq(7, 11)],
    ]);
    for (const move of chained) {
      expect(captures([move])).toEqual([[sq(6, 6), sq(3, 5), sq(4, 8)]]);
    }

    // No early stop at either intermediate landing.
    expect(paths(moves)).not.toContainEqual([sq(4, 4)]);
    expect(paths(moves)).not.toContainEqual([sq(4, 4), sq(2, 6)]);
  });

  it('runs a four-jump chain that returns to the vacated starting square', () => {
    const state = position({
      [sq(6, 6)]: 'O',
      [sq(5, 5)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(3, 7)]: 'x',
      [sq(5, 7)]: 'x',
    });

    const moves = fromSquare(state, 6, 6);
    const returning = moves.filter(
      (move) =>
        captures([move])[0]?.join(',') ===
        [sq(5, 5), sq(3, 5), sq(3, 7), sq(5, 7)].join(','),
    );

    const exact = returning.find(
      (move) =>
        paths([move])[0]?.join(',') ===
        [sq(4, 4), sq(2, 6), sq(4, 8), sq(6, 6)].join(','),
    );
    expect(exact).toBeDefined();
    expect(paths([exact as Move])).toEqual([[sq(4, 4), sq(2, 6), sq(4, 8), sq(6, 6)]]);
    expect(captures([exact as Move])).toEqual([[sq(5, 5), sq(3, 5), sq(3, 7), sq(5, 7)]]);
    expect((exact as Move).path.at(-1)).toBe(geometry.index(6, 6));
  });

  it('keeps a captured piece on the board and blocks the ray behind it', () => {
    const state = position({
      [sq(8, 8)]: 'O',
      [sq(6, 6)]: 'x',
      [sq(9, 9)]: 'x',
    });
    const moves = fromSquare(state, 8, 8);

    // Capturing (6,6) then turning back through it is impossible: the captured
    // piece still occupies (6,6) and blocks the diagonal towards (9,9).
    const afterFirst = moves.filter(
      (move) => geometry.name(move.captures[0] as never) === sq(6, 6),
    );
    expect(afterFirst.length).toBeGreaterThan(0);
    expect(afterFirst.every((move) => captures([move])[0]?.includes(sq(9, 9)) !== true)).toBe(
      true,
    );

    // The other direction captures (9,9) directly, so the enemy is not immune.
    const direct = moves.filter(
      (move) => geometry.name(move.captures[0] as never) === sq(9, 9),
    );
    expect(direct.length).toBeGreaterThan(0);
  });

  it('never captures the same enemy twice', () => {
    const state = position({ [sq(6, 6)]: 'O', [sq(5, 5)]: 'x' });
    const moves = fromSquare(state, 6, 6);
    expect(moves).toHaveLength(5);
    expect(moves.every((move) => move.captures.length === 1)).toBe(true);
    expect(new Set(captures(moves).flat())).toEqual(new Set([sq(5, 5)]));
  });

  it('returns several complete branches when an enemy can be taken either way', () => {
    const state = position({
      [sq(6, 6)]: 'O',
      [sq(5, 5)]: 'x',
      [sq(5, 7)]: 'x',
    });
    const moves = fromSquare(state, 6, 6);
    const firstCaptures = new Set(moves.map((move) => geometry.name(move.captures[0] as never)));
    expect(firstCaptures).toEqual(new Set([sq(5, 5), sq(5, 7)]));
  });
});

describe('compulsory capture with kings', () => {
  it('suppresses a man move when a king can capture', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'x', [sq(10, 2)]: 'o' });
    expect(hasCaptureAvailable(state)).toBe(true);
    expect(fromSquare(state, 10, 2)).toEqual([]);
  });

  it('suppresses king movement when a man can capture', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(8, 8)]: 'o', [sq(7, 7)]: 'x' });
    expect(hasCaptureAvailable(state)).toBe(true);
    expect(fromSquare(state, 5, 5)).toEqual([]);
  });

  it('keeps every capture when both kinds can capture', () => {
    const state = position({
      [sq(5, 5)]: 'O',
      [sq(2, 2)]: 'x',
      [sq(10, 2)]: 'o',
      [sq(9, 3)]: 'x',
    });
    const moves = legalMoves(state);
    expect(moves.every((move) => move.captures.length > 0)).toBe(true);
    const origins = new Set(moves.map((move) => move.from));
    expect(origins).toEqual(new Set([geometry.index(5, 5), geometry.index(10, 2)]));
  });
});

describe('generator contract', () => {
  it('orders moves deterministically by origin and landing', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(8, 8)]: 'O' });
    const moves = legalMoves(state);
    expect(moves).toEqual(legalMoves(state));

    const firstFrom = moves[0]?.from as number;
    const lastFrom = moves[moves.length - 1]?.from as number;
    expect(firstFrom).toBeLessThanOrEqual(lastFrom);

    const fromFirst = moves.filter((move) => move.from === firstFrom);
    const keys = fromFirst.map((move) => move.path[0] as number);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });

  it('freezes moves and leaves the state untouched', () => {
    const state = position({ [sq(5, 5)]: 'O' });
    const before = state.board.slice();
    const moves = legalMoves(state);
    expect(Object.isFrozen(moves)).toBe(true);
    expect(Object.isFrozen(moves[0])).toBe(true);
    expect(Object.isFrozen(moves[0]?.path)).toBe(true);
    expect(state.board).toEqual(before);
  });

  it('treats kings as ordinary capturable pieces for men', () => {
    const state = position({ [sq(5, 5)]: 'o', [sq(4, 4)]: 'X' });
    const moves = fromSquare(state, 5, 5);
    expect(moves).toHaveLength(1);
    expect(captures(moves)).toEqual([[sq(4, 4)]]);
  });
});
