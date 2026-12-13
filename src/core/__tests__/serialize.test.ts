import { applyMove, undo } from '../apply';
import { createGeometry, createInitialState } from '../board';
import { EngineError } from '../errors';
import { legalMoves, legalMovesFrom } from '../movegen';
import { DEFAULT_RULES } from '../rules';
import { deserialize, serialize, SERIALIZATION_VERSION } from '../serialize';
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

/** A fixture state with the status recomputed so it is internally consistent. */
function position(
  pieces: Parameters<typeof stateFromPieces>[1],
  options: Parameters<typeof stateFromPieces>[2] = {},
): GameState {
  const state = stateFromPieces(rules, pieces, options);
  return Object.freeze({ ...state, status: statusOf(state) });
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

function expectSameState(restored: GameState, original: GameState): void {
  expect(restored.board).toEqual(original.board);
  expect(restored.turn).toBe(original.turn);
  expect(restored.quietPlies).toBe(original.quietPlies);
  expect(restored.ply).toBe(original.ply);
  expect(restored.captured).toEqual(original.captured);
  expect(restored.status).toEqual(original.status);
  expect(restored.rules.version).toBe(original.rules.version);
  expect(restored.history).toHaveLength(original.history.length);
  restored.history.forEach((snapshot, index) => {
    const expected = original.history[index]!;
    expect(snapshot.board).toEqual(expected.board);
    expect(snapshot.turn).toBe(expected.turn);
    expect(snapshot.quietPlies).toBe(expected.quietPlies);
    expect(snapshot.ply).toBe(expected.ply);
    expect(snapshot.captured).toEqual(expected.captured);
    expect(snapshot.status).toEqual(expected.status);
  });
}

function roundTrip(state: GameState): GameState {
  return deserialize(serialize(state));
}

function tamperedState(
  state: GameState,
  mutate: (data: Record<string, unknown>) => void,
): string {
  const data = JSON.parse(serialize(state)) as Record<string, unknown>;
  mutate(data);
  return JSON.stringify(data);
}

function playQuietMoves(count: number): GameState {
  let state = createInitialState(rules);
  for (let turn = 0; turn < count; turn += 1) {
    state = applyMove(state, legalMoves(state)[0] as Move);
  }
  return state;
}

describe('serialize', () => {
  it('writes a versioned envelope and the complete initial state', () => {
    const state = createInitialState(rules);
    const data = JSON.parse(serialize(state)) as Record<string, unknown>;

    expect(data.format).toBe('sl-checkers-state');
    expect(data.version).toBe(SERIALIZATION_VERSION);
    expect(data.rulesVersion).toBe(rules.version);
    expect(data.turn).toBe('ivory');
    expect(data.ply).toBe(0);
    expect(data.quietPlies).toBe(0);
    expect(data.board).toHaveLength(144);
    expect(data.history).toEqual([]);
  });

  it('is deterministic for the same state', () => {
    const state = createInitialState(rules);
    expect(serialize(state)).toBe(serialize(state));
  });

  it('does not mutate the original state', () => {
    const state = createInitialState(rules);
    const before = serialize(state);
    serialize(state);
    expect(serialize(state)).toBe(before);
    expect(Object.isFrozen(state)).toBe(true);
    expect(Object.isFrozen(state.board)).toBe(true);
  });

  it('serializes a state after a quiet move', () => {
    const start = createInitialState(rules);
    const next = applyMove(start, legalMoves(start)[0] as Move);
    const restored = roundTrip(next);

    expectSameState(restored, next);
    expect(restored.history).toHaveLength(1);
    expect(restored.ply).toBe(1);
  });

  it('serializes a state after a capture', () => {
    const start = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    const move = legalMovesFrom(start, idx(6, 6))[0] as Move;
    const next = applyMove(start, move);
    const restored = roundTrip(next);

    expectSameState(restored, next);
    expect(restored.captured).toEqual({ ivory: 1, ebony: 0 });
  });

  it('serializes a state after a complete multi-capture chain', () => {
    const start = position({
      [sq(8, 8)]: 'o',
      [sq(7, 7)]: 'x',
      [sq(5, 5)]: 'x',
      [sq(0, 0)]: 'x',
    });
    const move = legalMovesFrom(start, idx(8, 8))[0] as Move;
    expect(move.captures).toHaveLength(2);
    const next = applyMove(start, move);

    expectSameState(roundTrip(next), next);
  });

  it('serializes a state after promotion', () => {
    const start = position({ [sq(1, 5)]: 'o', [sq(8, 8)]: 'x' });
    const move = legalMovesFrom(start, idx(1, 5)).find((candidate) => candidate.promotes);
    expect(move).toBeDefined();
    const next = applyMove(start, move as Move);

    expect(next.board).toContain(PIECE.ivoryKing);
    expectSameState(roundTrip(next), next);
  });

  it('serializes a state after king movement', () => {
    const start = position({ [sq(6, 6)]: 'O', [sq(0, 0)]: 'x' });
    const move = legalMoves(start)[0] as Move;
    const next = applyMove(start, move);

    expectSameState(roundTrip(next), next);
  });

  it('preserves non-zero move counters', () => {
    const state = Object.freeze({
      ...createInitialState(rules),
      quietPlies: 7,
      ply: 0,
    });
    const restored = roundTrip(state);
    expect(restored.quietPlies).toBe(7);
  });

  it('preserves draw status information', () => {
    const state = position(
      { [sq(6, 6)]: 'o', [sq(0, 0)]: 'x' },
      { quietPlies: 50, ply: 0 },
    );
    expect(state.status).toEqual({ kind: 'draw', reason: 'quiet-moves' });

    const restored = roundTrip(state);
    expect(restored.status).toEqual({ kind: 'draw', reason: 'quiet-moves' });
    expect(restored.quietPlies).toBe(50);
  });

  it('preserves a win status', () => {
    const start = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const next = applyMove(start, legalMovesFrom(start, idx(6, 6))[0] as Move);
    expect(next.status).toEqual({ kind: 'win', winner: 'ivory', reason: 'all-captured' });

    expect(roundTrip(next).status).toEqual(next.status);
  });
});

describe('deserialize', () => {
  it('restores the initial state exactly', () => {
    const state = createInitialState(rules);
    expectSameState(deserialize(serialize(state)), state);
  });

  it('restores states reached through different move types', () => {
    const start = createInitialState(rules);
    const quiet = applyMove(start, legalMoves(start)[0] as Move);

    const captureStart = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x', [sq(0, 0)]: 'x' });
    const capture = applyMove(captureStart, legalMovesFrom(captureStart, idx(6, 6))[0] as Move);

    const kingStart = position({ [sq(6, 6)]: 'O', [sq(0, 0)]: 'x' });
    const king = applyMove(kingStart, legalMoves(kingStart)[0] as Move);

    for (const state of [quiet, capture, king]) {
      expectSameState(roundTrip(state), state);
    }
  });

  it('restores a state that can still generate legal moves', () => {
    const start = createInitialState(rules);
    const restored = roundTrip(start);

    expect(legalMoves(restored).length).toBeGreaterThan(0);
    expect(legalMoves(restored)).toEqual(legalMoves(start));
  });

  it('restores a state that can continue the game', () => {
    const start = createInitialState(rules);
    const first = applyMove(start, legalMoves(start)[0] as Move);
    const restored = roundTrip(first);

    const continued = applyMove(restored, legalMoves(restored)[0] as Move);
    const expected = applyMove(first, legalMoves(first)[0] as Move);
    expect(serialize(continued)).toBe(serialize(expected));
  });

  it('restores the full undo history', () => {
    const start = createInitialState(rules);
    let state = start;
    for (let turn = 0; turn < 3; turn += 1) {
      state = applyMove(state, legalMoves(state)[0] as Move);
    }

    const restored = roundTrip(state);
    expect(restored.history).toHaveLength(3);
    expectSameState(restored, state);
  });

  it('retains a finished game status', () => {
    const start = position({ [sq(6, 6)]: 'o', [sq(5, 5)]: 'x' });
    const next = applyMove(start, legalMovesFrom(start, idx(6, 6))[0] as Move);
    const restored = roundTrip(next);

    expect(restored.status).toEqual({ kind: 'win', winner: 'ivory', reason: 'all-captured' });
    expect(applyMove.bind(null, restored)).toThrow(EngineError);
  });

  it('does not mutate the input string and is repeatable', () => {
    const state = createInitialState(rules);
    const json = serialize(state);
    const first = deserialize(json);
    const second = deserialize(json);

    expect(json).toBe(serialize(state));
    expect(serialize(first)).toBe(serialize(second));
  });

  it('rejects malformed JSON', () => {
    expectErrorCode(() => deserialize('{'), 'INVALID_SERIALIZED_STATE');
    expectErrorCode(() => deserialize('not json'), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects non-string input', () => {
    expectErrorCode(() => deserialize(42 as unknown as string), 'INVALID_SERIALIZED_STATE');
    expectErrorCode(() => deserialize(null as unknown as string), 'INVALID_SERIALIZED_STATE');
  });

  describe('rejects corrupted payloads', () => {
    function tampered(mutate: (data: Record<string, unknown>) => void): string {
      const data = JSON.parse(serialize(createInitialState(rules))) as Record<string, unknown>;
      mutate(data);
      return JSON.stringify(data);
    }

    it('wrong format name', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.format = 'other'))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('unsupported schema version', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.version = 99))),
        'UNSUPPORTED_SERIALIZED_VERSION',
      );
    });

    it('wrong rules version', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.rulesVersion = '0.9.0'))),
        'INVALID_RULES_VERSION',
      );
    });

    it('missing required fields', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void delete data.board)),
        'INVALID_SERIALIZED_STATE',
      );
      expectErrorCode(
        () => deserialize(tampered((data) => void delete data.history)),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid board length', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.board = [0, 1, 2]))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid piece codes', () => {
      const bad = tampered((data) => {
        (data.board as number[])[5] = 9;
      });
      expectErrorCode(() => deserialize(bad), 'INVALID_SERIALIZED_STATE');
    });

    it('pieces on unplayable squares', () => {
      const bad = tampered((data) => {
        (data.board as number[])[1] = PIECE.ivoryMan;
      });
      expectErrorCode(() => deserialize(bad), 'INVALID_SERIALIZED_STATE');
    });

    it('invalid player values', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.turn = 'red'))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid counters', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.quietPlies = -1))),
        'INVALID_SERIALIZED_STATE',
      );
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.ply = 1.5))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid captured counts', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void ((data.captured as Record<string, unknown>).ivory = -2))),
        'INVALID_SERIALIZED_STATE',
      );
      expectErrorCode(
        () => deserialize(tampered((data) => void ((data.captured as Record<string, unknown>).ebony = 300))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid status data', () => {
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.status = { kind: 'paused' }))),
        'INVALID_SERIALIZED_STATE',
      );
      expectErrorCode(
        () =>
          deserialize(
            tampered(
              (data) =>
                void (data.status = { kind: 'win', winner: 'ivory', reason: 'timeout' }),
            ),
          ),
        'INVALID_SERIALIZED_STATE',
      );
      expectErrorCode(
        () => deserialize(tampered((data) => void (data.status = { kind: 'draw', reason: 'bored' }))),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('status that does not match the position', () => {
      expectErrorCode(
        () =>
          deserialize(
            tampered(
              (data) =>
                void (data.status = {
                  kind: 'win',
                  winner: 'ebony',
                  reason: 'all-captured',
                }),
            ),
          ),
        'INVALID_SERIALIZED_STATE',
      );
    });

    it('invalid history entries', () => {
      const state = applyMove(createInitialState(rules), legalMoves(createInitialState(rules))[0] as Move);
      const data = JSON.parse(serialize(state)) as Record<string, unknown>;

      const wrongPly = JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
      ((wrongPly.history as Record<string, unknown>[])[0] as Record<string, unknown>).ply = 99;
      expectErrorCode(() => deserialize(JSON.stringify(wrongPly)), 'INVALID_SERIALIZED_STATE');

      const badBoard = JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
      (((badBoard.history as Record<string, unknown>[])[0] as Record<string, unknown>).board as number[])[5] = 9;
      expectErrorCode(() => deserialize(JSON.stringify(badBoard)), 'INVALID_SERIALIZED_STATE');
    });
  });
});

describe('deserialize history snapshot integrity', () => {
  it('rejects a historical snapshot with a forged win status', () => {
    const state = playQuietMoves(2);
    const json = tamperedState(state, (data) => {
      (data.history as Record<string, unknown>[])[0]!.status = {
        kind: 'win',
        winner: 'ebony',
        reason: 'all-captured',
      };
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects a historical snapshot with a forged draw status', () => {
    const state = playQuietMoves(2);
    const json = tamperedState(state, (data) => {
      (data.history as Record<string, unknown>[])[0]!.status = {
        kind: 'draw',
        reason: 'quiet-moves',
      };
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('restores valid historical snapshots with their recomputed statuses', () => {
    const state = playQuietMoves(3);
    const restored = roundTrip(state);

    expectSameState(restored, state);
    restored.history.forEach((snapshot) => {
      expect(snapshot.status).toEqual(statusOf(restored));
      expect(snapshot.status).toEqual({ kind: 'active' });
    });
  });

  it('restores the correct historical status after undo', () => {
    const state = playQuietMoves(3);
    const restored = roundTrip(state);
    const undone = undo(restored);

    expect(undone.status).toEqual(state.history[state.history.length - 1]!.status);
    expect(serialize(undone)).toBe(serialize(undo(state)));
  });

  it('rejects history with a missing intermediate ply', () => {
    const state = playQuietMoves(3);
    const json = tamperedState(state, (data) => {
      (data.history as Record<string, unknown>[]).splice(1, 1);
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects history whose last snapshot is not immediately before the current ply', () => {
    const state = playQuietMoves(2);
    const json = tamperedState(state, (data) => {
      (data.history as Record<string, unknown>[]).pop();
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('accepts empty history with a non-zero ply', () => {
    const state = Object.freeze({ ...createInitialState(rules), ply: 5 });
    const restored = roundTrip(state);

    expect(restored.ply).toBe(5);
    expect(restored.history).toHaveLength(0);
  });

  it('supports multiple undo operations after a round trip', () => {
    const state = playQuietMoves(3);
    let restored = roundTrip(state);

    restored = undo(restored);
    restored = undo(restored);

    expect(restored.history).toHaveLength(1);
    expect(restored.ply).toBe(1);
    expect(serialize(restored)).toBe(serialize(undo(undo(state))));
  });
});

describe('deserialize structural field validation', () => {
  function tampered(mutate: (data: Record<string, unknown>) => void): string {
    return tamperedState(createInitialState(rules), mutate);
  }

  it('rejects top-level JSON that is not an object', () => {
    expectErrorCode(() => deserialize('[]'), 'INVALID_SERIALIZED_STATE');
    expectErrorCode(() => deserialize('null'), 'INVALID_SERIALIZED_STATE');
    expectErrorCode(() => deserialize('42'), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects a non-object captured field', () => {
    expectErrorCode(
      () => deserialize(tampered((data) => void (data.captured = []))),
      'INVALID_SERIALIZED_STATE',
    );
  });

  it('rejects a non-object status field', () => {
    expectErrorCode(
      () => deserialize(tampered((data) => void (data.status = null))),
      'INVALID_SERIALIZED_STATE',
    );
  });

  it('rejects a non-object history entry', () => {
    const json = tamperedState(playQuietMoves(1), (data) => {
      (data.history as unknown[])[0] = null;
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });
});

describe('deserialize safe integer counters', () => {
  it('rejects ply beyond Number.MAX_SAFE_INTEGER', () => {
    const json = tamperedState(createInitialState(rules), (data) => {
      data.ply = Number.MAX_SAFE_INTEGER + 1;
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects quiet-move counters beyond Number.MAX_SAFE_INTEGER', () => {
    const json = tamperedState(createInitialState(rules), (data) => {
      data.quietPlies = Number.MAX_SAFE_INTEGER + 2;
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('rejects fractional and negative counters', () => {
    expectErrorCode(
      () =>
        deserialize(
          tamperedState(createInitialState(rules), (data) => void (data.quietPlies = 0.5)),
        ),
      'INVALID_SERIALIZED_STATE',
    );
    expectErrorCode(
      () =>
        deserialize(
          tamperedState(createInitialState(rules), (data) => void (data.ply = -1)),
        ),
      'INVALID_SERIALIZED_STATE',
    );
  });

  it('rejects non-numeric counters that JSON can express', () => {
    expectErrorCode(
      () => deserialize(tamperedState(createInitialState(rules), (data) => void (data.ply = null))),
      'INVALID_SERIALIZED_STATE',
    );
    expectErrorCode(
      () =>
        deserialize(
          tamperedState(
            playQuietMoves(1),
            (data) => void ((data.history as Record<string, unknown>[])[0]!.quietPlies = null),
          ),
        ),
      'INVALID_SERIALIZED_STATE',
    );
  });

  it('rejects unsafe historical counters', () => {
    const json = tamperedState(playQuietMoves(1), (data) => {
      (data.history as Record<string, unknown>[])[0]!.quietPlies =
        Number.MAX_SAFE_INTEGER + 1;
    });
    expectErrorCode(() => deserialize(json), 'INVALID_SERIALIZED_STATE');
  });

  it('accepts the safe integer boundary', () => {
    const state = Object.freeze({
      ...createInitialState(rules),
      ply: Number.MAX_SAFE_INTEGER,
    });
    const restored = roundTrip(state);
    expect(restored.ply).toBe(Number.MAX_SAFE_INTEGER);
  });
});
