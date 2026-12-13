/**
 * End-to-end gameplay scenarios (M3.7).
 *
 * Each test combines several approved rules rather than checking one helper in
 * isolation. Fixtures use algebraic squares so the board reads like a game.
 */

import { applyMove, canUndo, undo } from '../apply';
import { createGeometry, createInitialState, pieceAt } from '../board';
import { EngineError } from '../errors';
import { hasCaptureAvailable, legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { deserialize, serialize } from '../serialize';
import { statusOf } from '../status';
import { PIECE, type GameState, type Move, type Square } from '../types';
import { stateFromPieces } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function idx(row: number, col: number): Square {
  return geometry.index(row, col);
}

type PieceMap = Parameters<typeof stateFromPieces>[1];

/** A fixture whose cached status always matches its position. */
function position(
  pieces: PieceMap,
  options: Parameters<typeof stateFromPieces>[2] = {},
): GameState {
  const state = stateFromPieces(rules, pieces, options);
  return Object.freeze({ ...state, status: statusOf(state) });
}

function path(move: Move): string[] {
  return move.path.map((square) => geometry.name(square));
}

function captured(move: Move): string[] {
  return move.captures.map((square) => geometry.name(square));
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

function countPieces(state: GameState, color: 'ivory' | 'ebony'): number {
  return state.board.filter((piece) => {
    if (color === 'ivory') {
      return piece === PIECE.ivoryMan || piece === PIECE.ivoryKing;
    }
    return piece === PIECE.ebonyMan || piece === PIECE.ebonyKing;
  }).length;
}

function expectUndoRestores(before: GameState, after: GameState): void {
  expect(serialize(undo(after))).toBe(serialize(before));
}

describe('A. initial gameplay', () => {
  it('sets up a 12x12 board with 72 playable squares and 30 men each', () => {
    const state = createInitialState(rules);

    expect(geometry.size).toBe(12);
    expect(geometry.squareCount).toBe(144);
    expect(geometry.playableCount).toBe(72);
    expect(state.board).toHaveLength(144);
    expect(countPieces(state, 'ivory')).toBe(30);
    expect(countPieces(state, 'ebony')).toBe(30);
    expect(state.captured).toEqual({ ivory: 0, ebony: 0 });
  });

  it('starts with ivory to move and exactly 11 legal opening steps', () => {
    const state = createInitialState(rules);
    const moves = legalMoves(state);

    expect(state.turn).toBe('ivory');
    expect(state.status).toEqual({ kind: 'active' });
    expect(moves).toHaveLength(11);
    expect(moves.every((move) => move.captures.length === 0)).toBe(true);
    expect(moves.every((move) => move.path.length === 1)).toBe(true);
  });

  it('alternates turns and keeps piece counts stable through quiet play', () => {
    let state = createInitialState(rules);
    const turns: string[] = [state.turn];

    for (let ply = 1; ply <= 6; ply += 1) {
      const next = applyMove(state, legalMoves(state)[0] as Move);
      expect(next.ply).toBe(ply);
      expect(next.turn).toBe(state.turn === 'ivory' ? 'ebony' : 'ivory');
      // Captures may reduce material; the stored counts must stay in step.
      expect(countPieces(next, 'ivory')).toBe(30 - next.captured.ebony);
      expect(countPieces(next, 'ebony')).toBe(30 - next.captured.ivory);
      turns.push(next.turn);
      state = next;
    }

    expect(turns).toEqual(['ivory', 'ebony', 'ivory', 'ebony', 'ivory', 'ebony', 'ivory']);
    expect(state.status).toEqual({ kind: 'active' });
  });
});

describe('B. compulsory capture', () => {
  it('suppresses every quiet move when only one piece can capture', () => {
    const state = position({ f7: 'o', e8: 'x', c10: 'x', c2: 'o' });
    const moves = legalMoves(state);

    expect(hasCaptureAvailable(state)).toBe(true);
    expect(moves).toHaveLength(1);
    expect(moves[0]?.from).toBe(geometry.parse('f7'));
    expect(legalMovesFrom(state, geometry.parse('c2'))).toEqual([]);
  });

  it('offers captures from every piece that has one', () => {
    const state = position({
      [sq(5, 5)]: 'O',
      [sq(2, 2)]: 'x',
      [sq(10, 2)]: 'o',
      [sq(9, 3)]: 'x',
    });
    const moves = legalMoves(state);
    const origins = new Set(moves.map((move) => move.from));

    expect(moves.every((move) => move.captures.length > 0)).toBe(true);
    expect(origins).toEqual(new Set([idx(5, 5), idx(10, 2)]));
    expect(moves).toHaveLength(3);
  });

  it('allows a shorter complete chain and rejects a premature stop', () => {
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 3)]: 'x',
      [sq(7, 7)]: 'x',
    });
    const moves = legalMoves(state);

    expect(moves.map((move) => move.captures.length).sort()).toEqual([1, 2]);
    const shorter = moves.find((move) => move.captures.length === 1) as Move;
    expect(() => applyMove(state, shorter)).not.toThrow();

    const longer = moves.find((move) => move.captures.length === 2) as Move;
    const premature: Move = {
      from: longer.from,
      path: [longer.path[0] as Square],
      captures: [longer.captures[0] as Square],
      promotes: false,
    };
    expectErrorCode(() => applyMove(state, premature), 'ILLEGAL_MOVE');
  });
});

describe('C. complex capture sequences', () => {
  it('captures forwards and backwards in one turn', () => {
    const state = position({ [sq(2, 4)]: 'o', [sq(1, 3)]: 'x', [sq(1, 1)]: 'x' });
    const move = legalMoves(state)[0] as Move;

    expect(path(move)).toEqual([sq(0, 2), sq(2, 0)]);
    expect(captured(move)).toEqual([sq(1, 3), sq(1, 1)]);
  });

  it('changes direction twice in a three-jump chain', () => {
    const state = position({
      [sq(8, 4)]: 'o',
      [sq(7, 3)]: 'x',
      [sq(5, 3)]: 'x',
      [sq(3, 5)]: 'x',
    });
    const move = legalMoves(state)[0] as Move;

    expect(path(move)).toEqual([sq(6, 2), sq(4, 4), sq(2, 6)]);
    expect(captured(move)).toHaveLength(3);
  });

  it('returns both complete branches from a fork', () => {
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 3)]: 'x',
      [sq(7, 7)]: 'x',
      [sq(9, 9)]: 'x',
    });
    const moves = legalMoves(state);

    expect(moves).toHaveLength(2);
    expect(new Set(moves.map((move) => path(move)[0]))).toEqual(
      new Set([sq(4, 4), sq(8, 8)]),
    );
    expect(moves.every((move) => move.captures.length === 2)).toBe(true);
  });

  it('may return to the vacated origin and never jumps a piece twice', () => {
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(3, 7)]: 'x',
      [sq(5, 7)]: 'x',
    });
    const moves = legalMoves(state);

    expect(moves).toHaveLength(2);
    for (const move of moves) {
      expect(move.captures).toHaveLength(4);
      expect(new Set(move.captures).size).toBe(4);
      expect(move.path.at(-1)).toBe(idx(6, 6));
    }
  });

  it('offers every flying-king landing beyond a distant enemy', () => {
    const state = position({ [sq(5, 5)]: 'O', [sq(2, 2)]: 'x' });
    const moves = legalMovesFrom(state, idx(5, 5));

    expect(moves).toHaveLength(2);
    expect(moves.map((move) => path(move)[0]).sort()).toEqual([sq(0, 0), sq(1, 1)]);
  });

  it('removes captured pieces only after the complete turn', () => {
    const state = position({ [sq(8, 8)]: 'o', [sq(7, 7)]: 'x', [sq(5, 5)]: 'x' });
    const move = legalMoves(state)[0] as Move;

    // The input still holds every captured piece; only applyMove removes them.
    expect(pieceAt(state.board, idx(7, 7))).toBe(PIECE.ebonyMan);
    expect(pieceAt(state.board, idx(5, 5))).toBe(PIECE.ebonyMan);

    const next = applyMove(state, move);
    for (const square of move.captures) {
      expect(pieceAt(next.board, square)).toBe(PIECE.empty);
    }
    expect(next.captured.ivory).toBe(2);
  });
});

describe('D. promotion', () => {
  it('promotes a man that ends a quiet move on the far row', () => {
    const state = position({ [sq(1, 5)]: 'o', [sq(8, 8)]: 'x' });
    const move = legalMovesFrom(state, idx(1, 5)).find((candidate) => candidate.promotes) as Move;

    expect(move).toBeDefined();
    const next = applyMove(state, move);
    expect(pieceAt(next.board, move.path[0] as Square)).toBe(PIECE.ivoryKing);
  });

  it('promotes when a complete capture chain ends on the far row', () => {
    const state = position({
      [sq(4, 6)]: 'o',
      [sq(3, 5)]: 'x',
      [sq(1, 3)]: 'x',
    });
    const move = legalMoves(state)[0] as Move;

    expect(move.promotes).toBe(true);
    expect(pieceAt(applyMove(state, move).board, move.path.at(-1) as Square)).toBe(
      PIECE.ivoryKing,
    );
  });

  it('does not promote when the chain touches the far row and leaves again', () => {
    const state = position({
      [sq(2, 4)]: 'o',
      [sq(1, 3)]: 'x',
      [sq(1, 1)]: 'x',
    });
    const move = legalMoves(state)[0] as Move;

    expect(path(move)).toEqual([sq(0, 2), sq(2, 0)]);
    expect(move.promotes).toBe(false);
    expect(pieceAt(applyMove(state, move).board, idx(2, 0))).toBe(PIECE.ivoryMan);
  });

  it('lets a newly promoted king fly on its next turn', () => {
    const start = position({ [sq(1, 1)]: 'o', [sq(10, 10)]: 'x' });
    const promotion = legalMovesFrom(start, idx(1, 1)).find((move) => move.promotes) as Move;
    const afterPromotion = applyMove(start, promotion);

    expect(pieceAt(afterPromotion.board, idx(0, 0))).toBe(PIECE.ivoryKing);

    const ebonyMove = legalMoves(afterPromotion)[0] as Move;
    const afterReply = applyMove(afterPromotion, ebonyMove);
    const kingMoves = legalMovesFrom(afterReply, idx(0, 0));

    expect(kingMoves.length).toBeGreaterThan(1);
    expect(kingMoves.every((move) => move.captures.length === 0)).toBe(true);
    const farthest = Math.max(...kingMoves.map((move) => geometry.rowOf(move.path[0] as Square)));
    expect(farthest).toBeGreaterThan(1);
  });
});

describe('E. game termination', () => {
  it('wins by elimination when the last enemy piece is captured', () => {
    const state = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const next = applyMove(state, legalMovesFrom(state, idx(6, 6))[0] as Move);

    expect(next.status).toEqual({ kind: 'win', winner: 'ivory', reason: 'all-captured' });
    expect(countPieces(next, 'ebony')).toBe(0);
  });

  it('wins by blockade when the side to move has no legal move', () => {
    const state = position(
      { [sq(0, 0)]: 'x', [sq(1, 1)]: 'o', [sq(2, 2)]: 'o' },
      { turn: 'ebony' },
    );

    expect(legalMoves(state)).toHaveLength(0);
    expect(state.status).toEqual({ kind: 'win', winner: 'ivory', reason: 'no-moves' });
  });

  it('draws immediately when only kings remain, even with unequal counts', () => {
    const state = position({
      [sq(0, 0)]: 'O',
      [sq(2, 2)]: 'O',
      [sq(11, 11)]: 'X',
    });

    expect(statusOf(state)).toEqual({ kind: 'draw', reason: 'king-only' });
  });

  it('draws after 50 quiet plies', () => {
    const state = position(
      { [sq(0, 0)]: 'O', [sq(5, 5)]: 'o', [sq(11, 11)]: 'X' },
      { quietPlies: 50 },
    );
    expect(state.status).toEqual({ kind: 'draw', reason: 'quiet-moves' });
  });

  it('resets the quiet counter after a capture and after a man move', () => {
    const capture = position(
      { [sq(5, 5)]: 'O', [sq(2, 2)]: 'x', [sq(0, 10)]: 'x' },
      { quietPlies: 49 },
    );
    const afterCapture = applyMove(capture, legalMovesFrom(capture, idx(5, 5))[0] as Move);
    expect(afterCapture.quietPlies).toBe(0);

    const manMove = position(
      { [sq(5, 5)]: 'o', [sq(10, 10)]: 'x' },
      { quietPlies: 49 },
    );
    const afterMan = applyMove(manMove, legalMovesFrom(manMove, idx(5, 5))[0] as Move);
    expect(afterMan.quietPlies).toBe(0);
  });

  it('does not reset the quiet counter after a king move', () => {
    const state = position(
      { [sq(5, 5)]: 'O', [sq(10, 2)]: 'x' },
      { quietPlies: 48 },
    );
    const afterKing = applyMove(state, legalMovesFrom(state, idx(5, 5))[0] as Move);

    expect(afterKing.quietPlies).toBe(49);
    expect(afterKing.status).toEqual({ kind: 'active' });
  });

  it('gives elimination and blockade wins precedence over draws', () => {
    const elimination = position({ [sq(0, 0)]: 'O' }, { turn: 'ebony', quietPlies: 50 });
    expect(elimination.status).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    });

    const blockade = position(
      { [sq(0, 0)]: 'X', [sq(1, 1)]: 'O', [sq(2, 2)]: 'O' },
      { turn: 'ebony', quietPlies: 50 },
    );
    expect(blockade.status).toEqual({ kind: 'win', winner: 'ivory', reason: 'no-moves' });
  });

  it('rejects moves after the game has finished', () => {
    const state = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const move = legalMovesFrom(state, idx(6, 6))[0] as Move;
    const finished = applyMove(state, move);

    expect(finished.status.kind).toBe('win');
    expectErrorCode(() => applyMove(finished, move), 'GAME_OVER');
  });
});

describe('F. undo and restoration', () => {
  it('undoes quiet moves, captures, chains and promotions exactly', () => {
    const quiet = createInitialState(rules);
    expectUndoRestores(quiet, applyMove(quiet, legalMoves(quiet)[0] as Move));

    const single = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    expectUndoRestores(single, applyMove(single, legalMovesFrom(single, idx(6, 6))[0] as Move));

    const chain = position({
      [sq(8, 8)]: 'o',
      [sq(7, 7)]: 'x',
      [sq(5, 5)]: 'x',
      [sq(0, 0)]: 'x',
    });
    expectUndoRestores(chain, applyMove(chain, legalMovesFrom(chain, idx(8, 8))[0] as Move));

    const promotion = position({ [sq(1, 1)]: 'o', [sq(10, 10)]: 'x' });
    expectUndoRestores(
      promotion,
      applyMove(promotion, legalMovesFrom(promotion, idx(1, 1))[0] as Move),
    );
  });

  it('undoes a winning move back to an active game', () => {
    const state = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const finished = applyMove(state, legalMovesFrom(state, idx(6, 6))[0] as Move);

    expect(finished.status.kind).toBe('win');
    expectUndoRestores(state, finished);
    expect(undo(finished).status).toEqual({ kind: 'active' });
  });

  it('undoes a move that creates the king-only draw', () => {
    const state = position({
      [sq(5, 5)]: 'O',
      [sq(1, 1)]: 'o',
      [sq(10, 2)]: 'X',
    });
    const drawMove = legalMovesFrom(state, idx(1, 1)).find((move) => move.promotes) as Move;
    const drawn = applyMove(state, drawMove);

    expect(drawn.status).toEqual({ kind: 'draw', reason: 'king-only' });
    expectUndoRestores(state, drawn);
  });

  it('undoes a move that creates the 50-ply draw', () => {
    const state = position(
      { [sq(5, 5)]: 'O', [sq(11, 1)]: 'o', [sq(8, 0)]: 'X' },
      { quietPlies: 49 },
    );
    const drawn = applyMove(state, legalMovesFrom(state, idx(5, 5))[0] as Move);

    expect(drawn.status).toEqual({ kind: 'draw', reason: 'quiet-moves' });
    expectUndoRestores(state, drawn);
  });

  it('supports consecutive undos and keeps snapshots immutable', () => {
    let state = createInitialState(rules);
    const history: GameState[] = [state];
    for (let ply = 0; ply < 4; ply += 1) {
      state = applyMove(state, legalMoves(state)[0] as Move);
      history.push(state);
    }

    const firstSnapshot = state.history[0];
    expect(firstSnapshot).toBeDefined();
    expect(Object.isFrozen(firstSnapshot)).toBe(true);
    expect(Object.isFrozen(firstSnapshot?.board)).toBe(true);

    let restored = state;
    for (let ply = history.length - 1; ply > 0; ply -= 1) {
      expect(canUndo(restored)).toBe(true);
      restored = undo(restored);
      expect(serialize(restored)).toBe(serialize(history[ply - 1] as GameState));
    }
    expect(canUndo(restored)).toBe(false);
    expect(state.history[0]).toBe(firstSnapshot);
  });
});

describe('G. serialization and persistence', () => {
  function midGame(): GameState {
    let state = createInitialState(rules);
    for (let ply = 0; ply < 8; ply += 1) {
      state = applyMove(state, legalMoves(state)[0] as Move);
    }
    return state;
  }

  it('round-trips a realistic mid-game with its full undo history', () => {
    const state = midGame();
    const restored = deserialize(serialize(state));

    expect(restored.ply).toBe(8);
    expect(restored.history).toHaveLength(8);
    expect(serialize(restored)).toBe(serialize(state));
    expect(legalMoves(restored)).toEqual(legalMoves(state));

    const nextOriginal = applyMove(state, legalMoves(state)[0] as Move);
    const nextRestored = applyMove(restored, legalMoves(restored)[0] as Move);
    expect(serialize(nextRestored)).toBe(serialize(nextOriginal));
  });

  it('preserves promoted kings, captured counts and draw counters', () => {
    const capture = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    const afterCapture = applyMove(capture, legalMovesFrom(capture, idx(6, 6))[0] as Move);
    expect(deserialize(serialize(afterCapture)).captured).toEqual({ ivory: 1, ebony: 0 });

    const promotion = position({ [sq(1, 1)]: 'o', [sq(10, 10)]: 'x' });
    const promoted = applyMove(
      promotion,
      legalMovesFrom(promotion, idx(1, 1)).find((move) => move.promotes) as Move,
    );
    expect(deserialize(serialize(promoted)).board).toContain(PIECE.ivoryKing);

    const draw = position(
      { [sq(0, 0)]: 'O', [sq(5, 5)]: 'o', [sq(11, 11)]: 'X' },
      { quietPlies: 50 },
    );
    expect(deserialize(serialize(draw)).status).toEqual({ kind: 'draw', reason: 'quiet-moves' });
  });

  it('preserves game-over states and still rejects further moves', () => {
    const state = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const finished = applyMove(state, legalMovesFrom(state, idx(6, 6))[0] as Move);
    const restored = deserialize(serialize(finished));

    expect(restored.status).toEqual(finished.status);
    expectErrorCode(() => applyMove(restored, legalMoves(restored)[0] as Move), 'GAME_OVER');
  });

  it('rejects malformed, inconsistent, discontinuous and unsafe saved games', () => {
    const state = midGame();
    expectErrorCode(() => deserialize('{not json'), 'INVALID_SERIALIZED_STATE');

    const forged = JSON.parse(serialize(state)) as Record<string, unknown>;
    (forged.history as Record<string, unknown>[])[0]!.status = {
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    };
    expectErrorCode(() => deserialize(JSON.stringify(forged)), 'INVALID_SERIALIZED_STATE');

    const discontinuous = JSON.parse(serialize(state)) as Record<string, unknown>;
    (discontinuous.history as Record<string, unknown>[]).splice(1, 1);
    expectErrorCode(
      () => deserialize(JSON.stringify(discontinuous)),
      'INVALID_SERIALIZED_STATE',
    );

    const unsafe = JSON.parse(serialize(state)) as Record<string, unknown>;
    unsafe.ply = Number.MAX_SAFE_INTEGER + 1;
    expectErrorCode(() => deserialize(JSON.stringify(unsafe)), 'INVALID_SERIALIZED_STATE');
  });
});
