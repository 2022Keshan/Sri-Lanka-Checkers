import { applyMove, canUndo, undo } from '../apply';
import { createGeometry, createInitialState, pieceAt } from '../board';
import { EngineError } from '../errors';
import { legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { statusOf } from '../status';
import { PIECE, type GameState, type Move } from '../types';
import { stateFromPieces } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function idx(row: number, col: number) {
  return geometry.index(row, col);
}

function position(
  pieces: Parameters<typeof stateFromPieces>[1],
  options: Parameters<typeof stateFromPieces>[2] = {},
): GameState {
  return stateFromPieces(rules, pieces, options);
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

describe('applyMove', () => {
  it('applies a quiet man move, switches turn, and resets quietPlies', () => {
    const start = createInitialState(rules);
    const move = legalMoves(start)[0] as Move;
    const next = applyMove(start, move);

    expect(next.turn).toBe('ebony');
    expect(next.ply).toBe(1);
    expect(next.quietPlies).toBe(0);
    expect(pieceAt(next.board, move.from)).toBe(PIECE.empty);
    expect(pieceAt(next.board, move.path[0]!)).toBe(PIECE.ivoryMan);
    expect(next.status).toEqual({ kind: 'active' });
  });

  it('applies a single capture and updates captured count', () => {
    const start = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    const move = legalMovesFrom(start, idx(6, 6))[0] as Move;
    const next = applyMove(start, move);

    expect(pieceAt(next.board, idx(6, 6))).toBe(PIECE.empty);
    expect(pieceAt(next.board, idx(5, 5))).toBe(PIECE.empty);
    expect(pieceAt(next.board, idx(4, 4))).toBe(PIECE.ivoryMan);
    expect(next.captured).toEqual({ ivory: 1, ebony: 0 });
    expect(next.quietPlies).toBe(0);
  });

  it('applies a complete multi-capture chain and removes all captured pieces', () => {
    const start = position({
      [sq(8, 8)]: 'o',
      [sq(7, 7)]: 'x',
      [sq(5, 5)]: 'x',
      [sq(0, 0)]: 'x',
    });
    const move = legalMovesFrom(start, idx(8, 8))[0] as Move;
    expect(move.captures).toHaveLength(2);

    const next = applyMove(start, move);
    expect(pieceAt(next.board, idx(8, 8))).toBe(PIECE.empty);
    expect(pieceAt(next.board, idx(7, 7))).toBe(PIECE.empty);
    expect(pieceAt(next.board, idx(5, 5))).toBe(PIECE.empty);
    expect(pieceAt(next.board, idx(4, 4))).toBe(PIECE.ivoryMan);
    expect(next.captured).toEqual({ ivory: 2, ebony: 0 });
  });

  it('promotes a man when a quiet move or capture chain ends on the far row', () => {
    const start = position({ [sq(1, 1)]: 'o', [sq(10, 10)]: 'x' });
    const move = legalMovesFrom(start, idx(1, 1)).find((m) => m.path[0] === idx(0, 0)) as Move;
    expect(move.promotes).toBe(true);

    const next = applyMove(start, move);
    expect(pieceAt(next.board, idx(0, 0))).toBe(PIECE.ivoryKing);
  });

  it('applies king quiet moves and increments quietPlies, then resets on man move or capture', () => {
    const start = position({
      [sq(5, 5)]: 'O',
      [sq(10, 0)]: 'o',
      [sq(0, 10)]: 'x',
      [sq(1, 3)]: 'x',
    });

    const kingMove = legalMovesFrom(start, idx(5, 5))[0] as Move;
    const afterKing = applyMove(start, kingMove);
    expect(afterKing.quietPlies).toBe(1);

    const ebonyManMove = legalMovesFrom(afterKing, idx(1, 3))[0] as Move;
    const afterMan = applyMove(afterKing, ebonyManMove);
    expect(afterMan.quietPlies).toBe(0);
  });

  it('applies king captures and resets quietPlies', () => {
    const start = position(
      { [sq(5, 5)]: 'O', [sq(2, 2)]: 'x', [sq(0, 10)]: 'x' },
      { quietPlies: 12 },
    );
    const move = legalMovesFrom(start, idx(5, 5))[0] as Move;
    const next = applyMove(start, move);

    expect(pieceAt(next.board, idx(2, 2))).toBe(PIECE.empty);
    expect(next.quietPlies).toBe(0);
    expect(next.captured.ivory).toBe(1);
  });

  it('leaves the original state and board completely immutable', () => {
    const start = createInitialState(rules);
    const boardCopy = start.board.slice();
    const move = legalMoves(start)[0] as Move;
    const next = applyMove(start, move);

    expect(start.board).toEqual(boardCopy);
    expect(start.turn).toBe('ivory');
    expect(start.ply).toBe(0);
    expect(start.history).toHaveLength(0);
    expect(Object.isFrozen(next)).toBe(true);
    expect(Object.isFrozen(next.board)).toBe(true);
    expect(Object.isFrozen(next.history)).toBe(true);
  });
});

describe('typed errors', () => {
  it('throws NO_PIECE when moving from an empty square', () => {
    const start = createInitialState(rules);
    const fakeMove: Move = {
      from: idx(5, 5),
      path: [idx(4, 4)],
      captures: [],
      promotes: false,
    };
    expectErrorCode(() => applyMove(start, fakeMove), 'NO_PIECE');
  });

  it('throws NOT_YOUR_PIECE when moving an opponent piece', () => {
    const start = createInitialState(rules);
    const fakeMove: Move = {
      from: idx(4, 0),
      path: [idx(5, 1)],
      captures: [],
      promotes: false,
    };
    expectErrorCode(() => applyMove(start, fakeMove), 'NOT_YOUR_PIECE');
  });

  it('throws ILLEGAL_MOVE when the move is not in legalMovesFrom', () => {
    const start = createInitialState(rules);
    const illegal: Move = {
      from: idx(7, 1),
      path: [idx(5, 3)],
      captures: [],
      promotes: false,
    };
    expectErrorCode(() => applyMove(start, illegal), 'ILLEGAL_MOVE');
  });

  it('throws INVALID_BOARD when board length does not match rules', () => {
    const start = createInitialState(rules);
    const broken: GameState = { ...start, board: [] };
    const move = legalMoves(start)[0] as Move;
    expectErrorCode(() => applyMove(broken, move), 'INVALID_BOARD');
  });

  it('throws GAME_OVER when attempting a move after the game has ended', () => {
    const start = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const winningMove = legalMovesFrom(start, idx(6, 6))[0] as Move;
    const finished = applyMove(start, winningMove);
    expect(finished.status).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    });

    expectErrorCode(() => applyMove(finished, winningMove), 'GAME_OVER');
  });
});

describe('statusOf', () => {
  it('detects elimination victory when opponent has no remaining pieces', () => {
    const state = position({ [sq(5, 5)]: 'o' }, { turn: 'ebony' });
    expect(statusOf(state)).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    });
  });

  it('detects blockade victory when the side to move has no legal moves', () => {
    // Ebony man at (0, 0) cannot move backwards; blocked at (1, 1) by ivory man,
    // and (2, 2) is occupied so no capture is possible.
    const state = position(
      { [sq(0, 0)]: 'x', [sq(1, 1)]: 'o', [sq(2, 2)]: 'o' },
      { turn: 'ebony' },
    );
    expect(legalMoves(state)).toHaveLength(0);
    expect(statusOf(state)).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'no-moves',
    });
  });

  it('detects immediate king-only draw even with unequal king counts (2 vs 1)', () => {
    const state = position({
      [sq(0, 0)]: 'O',
      [sq(2, 2)]: 'O',
      [sq(11, 11)]: 'X',
    });
    expect(statusOf(state)).toEqual({ kind: 'draw', reason: 'king-only' });
  });

  it('detects 50-ply quiet-moves draw', () => {
    const state = position(
      { [sq(0, 0)]: 'O', [sq(5, 5)]: 'o', [sq(11, 11)]: 'X' },
      { quietPlies: 50 },
    );
    expect(statusOf(state)).toEqual({ kind: 'draw', reason: 'quiet-moves' });
  });

  it('gives elimination and blockade victories precedence over draw conditions', () => {
    // King-only + 50 quiet plies, but ebony has 0 pieces -> ivory wins by all-captured
    const elim = position({ [sq(0, 0)]: 'O' }, { turn: 'ebony', quietPlies: 50 });
    expect(statusOf(elim)).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    });

    // King-only + 50 quiet plies, but ebony king at (0,0) is blockaded -> ivory wins by no-moves
    const blockade = position(
      { [sq(0, 0)]: 'X', [sq(1, 1)]: 'O', [sq(2, 2)]: 'O' },
      { turn: 'ebony', quietPlies: 50 },
    );
    expect(statusOf(blockade)).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'no-moves',
    });
  });
});

describe('undo', () => {
  it('throws NOTHING_TO_UNDO on initial state and reports canUndo=false', () => {
    const start = createInitialState(rules);
    expect(canUndo(start)).toBe(false);
    expectErrorCode(() => undo(start), 'NOTHING_TO_UNDO');
  });

  it('restores exact state across multiple consecutive undo operations', () => {
    const s0 = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    const m1 = legalMovesFrom(s0, idx(6, 6))[0] as Move;
    const s1 = applyMove(s0, m1);

    const m2 = legalMovesFrom(s1, idx(0, 0))[0] as Move;
    const s2 = applyMove(s1, m2);

    expect(canUndo(s2)).toBe(true);
    const u1 = undo(s2);
    expect(u1.board).toEqual(s1.board);
    expect(u1.turn).toBe(s1.turn);
    expect(u1.ply).toBe(s1.ply);
    expect(u1.quietPlies).toBe(s1.quietPlies);
    expect(u1.captured).toEqual(s1.captured);
    expect(u1.status).toEqual(s1.status);

    const u0 = undo(u1);
    expect(u0.board).toEqual(s0.board);
    expect(u0.turn).toBe(s0.turn);
    expect(u0.ply).toBe(s0.ply);
    expect(u0.quietPlies).toBe(s0.quietPlies);
    expect(u0.captured).toEqual(s0.captured);
    expect(u0.status).toEqual(s0.status);
    expect(canUndo(u0)).toBe(false);
  });

  it('can undo a finished game back to active status', () => {
    const s0 = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const winMove = legalMovesFrom(s0, idx(6, 6))[0] as Move;
    const s1 = applyMove(s0, winMove);
    expect(s1.status.kind).toBe('win');

    const restored = undo(s1);
    expect(restored.status).toEqual({ kind: 'active' });
    expect(restored.captured).toEqual({ ivory: 0, ebony: 0 });
  });
});
