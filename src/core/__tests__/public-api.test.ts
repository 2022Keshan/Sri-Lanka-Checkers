import * as core from '..';
import { createGeometry, createInitialState } from '../board';
import { legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import type { GameState, Move } from '../types';
import { stateFromPieces } from './fixtures';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number) {
  return geometry.index(row, col);
}

function name(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

function captureState(): GameState {
  return stateFromPieces(rules, {
    [name(6, 6)]: 'o',
    [name(5, 5)]: 'x',
    [name(3, 5)]: 'x',
    [name(3, 7)]: 'x',
    [name(5, 7)]: 'x',
  });
}

function kingState(): GameState {
  return stateFromPieces(rules, {
    [name(6, 6)]: 'O',
    [name(0, 0)]: 'x',
    [name(8, 8)]: 'x',
  });
}

describe('public core API', () => {
  it('exposes every supported engine function from the package root', () => {
    const functions: readonly unknown[] = [
      core.createEngine,
      core.createInitialState,
      core.legalMoves,
      core.legalMovesFrom,
      core.isLegalMove,
      core.applyMove,
      core.undo,
      core.canUndo,
      core.statusOf,
      core.serialize,
      core.deserialize,
      core.moveKey,
    ];

    for (const implementation of functions) {
      expect(typeof implementation).toBe('function');
    }
  });

  it('exposes rule definitions, types and errors', () => {
    expect(core.DEFAULT_RULES.version).toBe('1.0.0');
    expect(core.RULE_SET_VERSION).toBe('1.0.0');
    expect(core.PIECE.ivoryMan).toBe(1);
    expect(typeof core.EngineError).toBe('function');
    expect(new core.EngineError('ILLEGAL_MOVE')).toBeInstanceOf(Error);
  });

  it('createEngine binds the default rules and initial state', () => {
    const engine = core.createEngine();
    expect(engine.rules).toBe(DEFAULT_RULES);

    const state = engine.createInitialState();
    expect(state.turn).toBe('ivory');
    expect(engine.legalMoves(state).length).toBe(legalMoves(state).length);
    expect(engine.statusOf(state)).toEqual({ kind: 'active' });
  });

  it('createEngine exposes a working end-to-end facade', () => {
    const engine = core.createEngine();
    const start = engine.createInitialState();
    const move = engine.legalMoves(start)[0] as Move;

    expect(engine.isLegalMove(start, move)).toBe(true);
    const next = engine.applyMove(start, move);
    expect(next.ply).toBe(1);
    expect(engine.canUndo(next)).toBe(true);
    expect(engine.undo(next)).toEqual(start);

    const restored = engine.deserialize(engine.serialize(next));
    expect(engine.serialize(restored)).toBe(engine.serialize(next));
  });

  it('loads the package root without a circular import', () => {
    expect(core.createEngine).toBeDefined();
    expect(core.createEngine()).toBeDefined();
  });
});

describe('isLegalMove', () => {
  it('accepts every generated move', () => {
    const state = createInitialState(rules);
    for (const move of legalMoves(state)) {
      expect(core.isLegalMove(state, move)).toBe(true);
    }
  });

  it('rejects a move from the wrong square or with a changed path', () => {
    const state = createInitialState(rules);
    const move = legalMoves(state)[0] as Move;

    expect(core.isLegalMove(state, { ...move, from: sq(0, 0) })).toBe(false);
    expect(core.isLegalMove(state, { ...move, promotes: !move.promotes })).toBe(false);
    expect(core.isLegalMove(state, { ...move, path: [sq(0, 0)] })).toBe(false);
  });

  it('rejects an illegal move for an empty square', () => {
    const state = createInitialState(rules);
    const move: Move = {
      from: sq(5, 5),
      path: [sq(4, 4)],
      captures: [],
      promotes: false,
    };
    expect(core.isLegalMove(state, move)).toBe(false);
  });
});

describe('moveKey', () => {
  it('is stable for the same move and does not mutate it', () => {
    const state = createInitialState(rules);
    const move = legalMoves(state)[0] as Move;
    const key = core.moveKey(move);

    expect(core.moveKey(move)).toBe(key);
    expect(core.moveKey({ ...move })).toBe(key);
    expect(Object.isFrozen(move)).toBe(true);
  });

  it('gives every legal quiet move a distinct key', () => {
    const keys = legalMoves(createInitialState(rules)).map(core.moveKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('distinguishes a capture from a quiet move with the same from-square', () => {
    const state = captureState();
    const moves = legalMovesFrom(state, sq(6, 6));
    const chain = moves[0] as Move;

    expect(chain.captures.length).toBeGreaterThan(0);
    expect(core.moveKey(chain)).not.toBe(
      core.moveKey({ ...chain, captures: [], path: [sq(6, 6)] }),
    );
  });

  it('distinguishes different lands for a flying king', () => {
    const state = kingState();
    const kingMoves = legalMovesFrom(state, sq(6, 6));

    expect(kingMoves.length).toBeGreaterThan(1);
    const keys = kingMoves.map(core.moveKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('distinguishes promotion from a non-promoting move with the same path', () => {
    const move: Move = {
      from: sq(1, 5),
      path: [sq(0, 4)],
      captures: [],
      promotes: false,
    };
    expect(core.moveKey(move)).not.toBe(core.moveKey({ ...move, promotes: true }));
  });

  it('distinguishes the order of captures in a chain', () => {
    const move: Move = {
      from: sq(8, 8),
      path: [sq(6, 6), sq(4, 4)],
      captures: [sq(7, 7), sq(5, 5)],
      promotes: false,
    };
    const reordered: Move = { ...move, captures: [sq(5, 5), sq(7, 7)] };
    expect(core.moveKey(move)).not.toBe(core.moveKey(reordered));
  });
});
