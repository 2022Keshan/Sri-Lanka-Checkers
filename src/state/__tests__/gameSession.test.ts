import {
  DEFAULT_RULES,
  PIECE,
  createEmptyBoard,
  createGeometry,
  createInitialState,
  legalMovesFrom,
  statusOf,
  type Color,
  type GameState,
  type GameStatus,
  type PieceCode,
} from '@core/index';

import {
  capturingSquares,
  createGameSession,
  destinationOptions,
  displayBoard,
  isCaptureRequired,
  isChainActive,
  pendingCaptures,
  restartSession,
  selectableSquares,
  tapSquare,
  undoSession,
  type GameSession,
} from '../gameSession';

const rules = DEFAULT_RULES;
const geometry = createGeometry(rules);

function sq(row: number, col: number): string {
  return geometry.name(geometry.index(row, col));
}

const PIECE_BY_CHAR: Readonly<Record<string, PieceCode>> = {
  o: PIECE.ivoryMan,
  O: PIECE.ivoryKing,
  x: PIECE.ebonyMan,
  X: PIECE.ebonyKing,
};

interface PositionOptions {
  readonly turn?: Color;
  readonly quietPlies?: number;
}

/**
 * Sparse test position on the real engine rules. Test-only: it never ships in
 * the app and does not re-implement any rule beyond placing pieces.
 */
function position(
  pieces: Readonly<Record<string, string>>,
  options: PositionOptions = {},
): GameState {
  const board = createEmptyBoard(rules);
  for (const [name, char] of Object.entries(pieces)) {
    const piece = PIECE_BY_CHAR[char];
    if (piece === undefined) {
      throw new Error(`unknown fixture piece ${char}`);
    }
    board[geometry.parse(name)] = piece;
  }

  const base: GameState = {
    rules,
    board: Object.freeze(board),
    turn: options.turn ?? 'ivory',
    quietPlies: options.quietPlies ?? 0,
    ply: 0,
    captured: Object.freeze({ ivory: 0, ebony: 0 }),
    status: Object.freeze({ kind: 'active' }) as GameStatus,
    history: Object.freeze([]),
  };
  return Object.freeze({ ...base, status: statusOf(base) });
}

function sessionFrom(pieces: Readonly<Record<string, string>>, options: PositionOptions = {}): GameSession {
  return createGameSession(position(pieces, options));
}

function tap(session: GameSession, name: string): GameSession {
  return tapSquare(session, geometry.parse(name));
}

describe('gameplay session: new match', () => {
  it('opens the approved starting position with ivory to move', () => {
    const session = createGameSession();

    expect(session.engineState).toEqual(createInitialState(rules));
    expect(session.engineState.turn).toBe('ivory');
    expect(session.engineState.board.filter((piece) => piece === PIECE.ivoryMan)).toHaveLength(30);
    expect(session.engineState.board.filter((piece) => piece === PIECE.ebonyMan)).toHaveLength(30);
    expect(session.selected).toBeNull();
    expect(session.lastMove).toBeNull();
    expect(session.feedback).toBeNull();
  });

  it('never mutates the engine board while the player taps around', () => {
    const session = createGameSession();
    const original = [...session.engineState.board];

    tap(tap(tap(tap(session, sq(7, 1)), sq(6, 2)), sq(7, 3)), sq(10, 0));

    expect(original).toEqual(createInitialState(rules).board);
    expect(Object.isFrozen(session.engineState.board)).toBe(true);
  });
});

describe('gameplay session: selection', () => {
  it('selects a movable piece and offers every legal destination', () => {
    const session = tap(createGameSession(), sq(7, 1));
    const names = destinationOptions(session).map((option) => geometry.name(option.square));

    expect(session.selected).toBe(geometry.index(7, 1));
    expect(names).toEqual(expect.arrayContaining([sq(6, 0), sq(6, 2)]));
    expect(names).toHaveLength(2);
  });

  it('moves another own piece before committing the first selection', () => {
    const first = tap(createGameSession(), sq(7, 1));
    const second = tap(first, sq(7, 3));

    expect(second.selected).toBe(geometry.index(7, 3));
    expect(second.engineState.ply).toBe(0);
  });

  it('ignores an opponent piece and says whose move it is', () => {
    const session = tap(createGameSession(), sq(4, 0));

    expect(session.selected).toBeNull();
    expect(session.feedback?.kind).toBe('error');
    expect(session.feedback?.message).toMatch(/ebony piece/i);
    expect(session.engineState.turn).toBe('ivory');
  });

  it('explains an empty square tapped before a piece is selected', () => {
    const session = tap(createGameSession(), sq(6, 0));

    expect(session.selected).toBeNull();
    expect(session.feedback).toEqual({ kind: 'error', message: 'Select a piece first.' });
  });

  it('deselects when the selected square is tapped again', () => {
    const selected = tap(createGameSession(), sq(7, 1));
    const cleared = tap(selected, sq(7, 1));

    expect(cleared.selected).toBeNull();
  });
});

describe('gameplay session: ordinary movement', () => {
  it('applies a quiet move through the engine and passes the turn', () => {
    const moved = tap(tap(createGameSession(), sq(7, 1)), sq(6, 2));
    const from = geometry.index(7, 1);
    const to = geometry.index(6, 2);

    expect(moved.engineState.turn).toBe('ebony');
    expect(moved.engineState.ply).toBe(1);
    expect(moved.engineState.board[from]).toBe(PIECE.empty);
    expect(moved.engineState.board[to]).toBe(PIECE.ivoryMan);
    expect(moved.selected).toBeNull();
    expect(moved.lastMove).toEqual({ from, path: [to] });
    expect(moved.feedback).toBeNull();
  });

  it('rejects an illegal destination without moving or changing turns', () => {
    const session = tap(tap(createGameSession(), sq(7, 1)), sq(5, 3));

    expect(session.engineState).toEqual(createInitialState(rules));
    expect(session.feedback?.kind).toBe('error');
    expect(session.selected).toBe(geometry.index(7, 1));
  });

  it('rejects a backwards step for an ordinary man', () => {
    const session = tap(tap(createGameSession(), sq(7, 1)), sq(8, 2));

    expect(session.engineState.ply).toBe(0);
    expect(session.engineState.turn).toBe('ivory');
    expect(session.feedback?.kind).toBe('error');
  });

  it('does not apply a move twice on a rapid repeated tap', () => {
    const once = tap(tap(createGameSession(), sq(7, 1)), sq(6, 2));
    const twice = tap(once, sq(6, 2));

    expect(once.engineState.ply).toBe(1);
    expect(twice.engineState.ply).toBe(1);
    expect(twice.engineState.turn).toBe('ebony');
  });
});

describe('gameplay session: compulsory capture', () => {
  const captureBoard = { [sq(7, 1)]: 'o', [sq(6, 2)]: 'x' };

  it('reports compulsory capture and only offers capturing pieces', () => {
    const session = sessionFrom(captureBoard);

    expect(isCaptureRequired(session)).toBe(true);
    expect(capturingSquares(session)).toEqual([geometry.index(7, 1)]);
    expect(selectableSquares(session)).toEqual([geometry.index(7, 1)]);
  });

  it('refuses an ordinary quiet move while a capture exists', () => {
    const selected = tap(sessionFrom(captureBoard), sq(7, 1));
    const refused = tap(selected, sq(6, 0));

    expect(refused.engineState.ply).toBe(0);
    expect(refused.engineState.turn).toBe('ivory');
    expect(refused.feedback?.kind).toBe('error');
  });

  it('applies a forward capture and updates the captured count once', () => {
    const landed = tap(sessionFrom(captureBoard), sq(7, 1));
    const options = destinationOptions(landed);
    expect(options).toEqual([{ square: geometry.index(5, 3), captures: true }]);

    const done = tap(landed, sq(5, 3));

    expect(done.engineState.captured.ivory).toBe(1);
    expect(done.engineState.board[geometry.index(6, 2)]).toBe(PIECE.empty);
    expect(done.engineState.turn).toBe('ebony');
    expect(done.engineState.ply).toBe(1);
  });

  it('supports a backward capture', () => {
    const session = sessionFrom({ [sq(7, 3)]: 'o', [sq(8, 2)]: 'x' });
    const selected = tap(session, sq(7, 3));
    const done = tap(selected, sq(9, 1));

    expect(done.engineState.captured.ivory).toBe(1);
    expect(done.engineState.board[geometry.index(9, 1)]).toBe(PIECE.ivoryMan);
    expect(done.engineState.turn).toBe('ebony');
  });
});

describe('gameplay session: capture chains', () => {
  const chainBoard = {
    [sq(7, 1)]: 'o',
    [sq(6, 2)]: 'x',
    [sq(4, 4)]: 'x',
  };

  it('advances one landing at a time without committing the engine', () => {
    const selected = tap(sessionFrom(chainBoard), sq(7, 1));
    expect(destinationOptions(selected).map((option) => option.square)).toEqual([
      geometry.index(5, 3),
    ]);

    const midway = tap(selected, sq(5, 3));

    expect(isChainActive(midway)).toBe(true);
    expect(midway.engineState.ply).toBe(0);
    expect(midway.engineState.board[geometry.index(7, 1)]).toBe(PIECE.ivoryMan);
    expect(midway.engineState.board[geometry.index(6, 2)]).toBe(PIECE.ebonyMan);
    expect(midway.engineState.board[geometry.index(4, 4)]).toBe(PIECE.ebonyMan);
    expect(displayBoard(midway)[geometry.index(5, 3)]).toBe(PIECE.ivoryMan);
    expect(displayBoard(midway)[geometry.index(7, 1)]).toBe(PIECE.empty);
    expect(pendingCaptures(midway)).toEqual([geometry.index(6, 2)]);
    expect(destinationOptions(midway).map((option) => option.square)).toEqual([
      geometry.index(3, 5),
    ]);
  });

  it('commits the complete chain exactly once with both captures', () => {
    const done = tap(
      tap(tap(sessionFrom(chainBoard), sq(7, 1)), sq(5, 3)),
      sq(3, 5),
    );

    expect(done.engineState.ply).toBe(1);
    expect(done.engineState.turn).toBe('ebony');
    expect(done.engineState.captured.ivory).toBe(2);
    expect(done.engineState.board[geometry.index(6, 2)]).toBe(PIECE.empty);
    expect(done.engineState.board[geometry.index(4, 4)]).toBe(PIECE.empty);
    expect(done.engineState.board[geometry.index(3, 5)]).toBe(PIECE.ivoryMan);
    expect(done.lastMove?.path).toEqual([geometry.index(5, 3), geometry.index(3, 5)]);
  });

  it('does not allow switching piece in the middle of a chain', () => {
    const midway = tap(tap(sessionFrom(chainBoard), sq(7, 1)), sq(5, 3));
    const attempted = tap(midway, sq(7, 3));

    expect(attempted.selected).toBe(midway.selected);
    expect(attempted.pendingPath).toEqual(midway.pendingPath);
    expect(attempted.feedback?.kind).toBe('error');
    expect(attempted.engineState).toBe(midway.engineState);
  });

  it('does not allow ending a chain early', () => {
    const midway = tap(tap(sessionFrom(chainBoard), sq(7, 1)), sq(5, 3));
    const early = tap(midway, sq(4, 6));

    expect(early.engineState).toBe(midway.engineState);
    expect(early.pendingPath).toEqual(midway.pendingPath);
    expect(early.feedback?.message).toMatch(/continue the capture/i);
  });

  it('offers both branches and follows the chosen prefix', () => {
    const branchBoard = {
      [sq(7, 1)]: 'o',
      [sq(6, 2)]: 'x',
      [sq(4, 4)]: 'x',
      [sq(4, 2)]: 'x',
    };
    const midway = tap(tap(sessionFrom(branchBoard), sq(7, 1)), sq(5, 3));
    const options = destinationOptions(midway).map((option) => option.square);

    expect(options).toEqual(expect.arrayContaining([geometry.index(3, 1), geometry.index(3, 5)]));
    expect(options).toHaveLength(2);

    const done = tap(midway, sq(3, 5));
    expect(done.engineState.captured.ivory).toBe(2);
    expect(done.engineState.board[geometry.index(4, 2)]).toBe(PIECE.ebonyMan);
  });

  it('walks a complete engine chain that returns to its origin', () => {
    const state = position({
      [sq(6, 6)]: 'o',
      [sq(5, 5)]: 'x',
      [sq(3, 5)]: 'x',
      [sq(3, 7)]: 'x',
      [sq(5, 7)]: 'x',
    });
    const move = legalMovesFrom(state, geometry.index(6, 6))[0];
    if (move === undefined) {
      throw new Error('fixture must expose a returning chain');
    }

    let session = createGameSession(state);
    session = tap(session, sq(6, 6));
    for (const square of move.path) {
      session = tapSquare(session, square);
    }

    expect(session.engineState.ply).toBe(1);
    expect(session.engineState.captured.ivory).toBe(4);
    expect(session.engineState.board[geometry.index(6, 6)]).toBe(PIECE.ivoryMan);
    expect(session.engineState.turn).toBe('ebony');
  });

  it('keeps pending removal markings only during the chain', () => {
    const midway = tap(tap(sessionFrom(chainBoard), sq(7, 1)), sq(5, 3));
    expect(pendingCaptures(midway)).toHaveLength(1);

    const done = tap(midway, sq(3, 5));
    expect(pendingCaptures(done)).toEqual([]);
  });
});

describe('gameplay session: flying kings', () => {
  it('offers every long-range quiet landing', () => {
    const session = tap(sessionFrom({ [sq(9, 3)]: 'O', [sq(4, 0)]: 'x' }), sq(9, 3));
    const names = destinationOptions(session).map((option) => geometry.name(option.square));

    expect(names).toEqual(
      expect.arrayContaining([
        geometry.name(geometry.index(6, 0)),
        geometry.name(geometry.index(1, 11)),
        geometry.name(geometry.index(11, 1)),
        geometry.name(geometry.index(11, 5)),
      ]),
    );
    expect(names).toHaveLength(15);
  });

  it('offers every landing beyond a distant captured piece', () => {
    const session = tap(sessionFrom({ [sq(9, 3)]: 'O', [sq(7, 5)]: 'x' }), sq(9, 3));
    const options = destinationOptions(session);

    expect(options).toHaveLength(6);
    expect(options.every((option) => option.captures)).toBe(true);
    expect(options.map((option) => option.square)).toEqual(
      expect.arrayContaining([geometry.index(6, 6), geometry.index(1, 11)]),
    );
  });

  it('captures at range and removes the piece once', () => {
    const done = tap(
      tap(sessionFrom({ [sq(9, 3)]: 'O', [sq(7, 5)]: 'x' }), sq(9, 3)),
      sq(4, 8),
    );

    expect(done.engineState.captured.ivory).toBe(1);
    expect(done.engineState.board[geometry.index(7, 5)]).toBe(PIECE.empty);
    expect(done.engineState.board[geometry.index(4, 8)]).toBe(PIECE.ivoryKing);
  });

  it('does not slide through a blocking piece', () => {
    const session = tap(
      sessionFrom({ [sq(9, 3)]: 'O', [sq(7, 5)]: 'x', [sq(6, 6)]: 'x' }),
      sq(9, 3),
    );

    expect(isCaptureRequired(session)).toBe(false);
    const names = destinationOptions(session).map((option) => geometry.name(option.square));
    expect(names).not.toContain(sq(7, 5));
    expect(names).not.toContain(sq(6, 6));
  });
});

describe('gameplay session: promotion', () => {
  it('promotes a man that finishes its turn on the last row', () => {
    const session = tap(sessionFrom({ [sq(1, 1)]: 'o', [sq(4, 0)]: 'x' }), sq(1, 1));
    expect(destinationOptions(session).map((option) => option.square)).toEqual(
      expect.arrayContaining([geometry.index(0, 0), geometry.index(0, 2)]),
    );

    const done = tap(session, sq(0, 0));

    expect(done.engineState.board[geometry.index(0, 0)]).toBe(PIECE.ivoryKing);
    expect(done.feedback).toEqual({ kind: 'success', message: 'Ivory promoted to Dama.' });
    expect(done.engineState.turn).toBe('ebony');
  });

  it('keeps a man a man while a capture chain is unfinished', () => {
    const midway = tap(
      tap(sessionFrom({ [sq(7, 1)]: 'o', [sq(6, 2)]: 'x', [sq(4, 4)]: 'x' }), sq(7, 1)),
      sq(5, 3),
    );

    expect(displayBoard(midway)[geometry.index(5, 3)]).toBe(PIECE.ivoryMan);
    expect(midway.engineState.board[geometry.index(0, 0)]).not.toBe(PIECE.ivoryKing);
  });

  it('does not promote a capture that ends short of the last row', () => {
    const done = tap(
      tap(sessionFrom({ [sq(7, 1)]: 'o', [sq(6, 2)]: 'x' }), sq(7, 1)),
      sq(5, 3),
    );

    expect(done.engineState.board[geometry.index(5, 3)]).toBe(PIECE.ivoryMan);
    expect(done.feedback).toBeNull();
  });
});

describe('gameplay session: undo', () => {
  it('cannot undo before the first completed move', () => {
    const session = createGameSession();
    expect(undoSession(session)).toBe(session);
  });

  it('restores the previous position, turn and counters one move at a time', () => {
    const moved = tap(tap(createGameSession(), sq(7, 1)), sq(6, 2));
    const undone = undoSession(moved);

    expect(undone.engineState).toEqual(createInitialState(rules));
    expect(undone.engineState.turn).toBe('ivory');
    expect(undone.selected).toBeNull();
    expect(undone.lastMove).toBeNull();
    expect(undone.engineState.captured.ivory).toBe(0);
  });

  it('restores a captured piece and a promoted piece', () => {
    const captured = tap(
      tap(sessionFrom({ [sq(7, 1)]: 'o', [sq(6, 2)]: 'x' }), sq(7, 1)),
      sq(5, 3),
    );
    const afterCapture = undoSession(captured);
    expect(afterCapture.engineState.board[geometry.index(6, 2)]).toBe(PIECE.ebonyMan);
    expect(afterCapture.engineState.captured.ivory).toBe(0);

    const promoted = tap(tap(sessionFrom({ [sq(1, 1)]: 'o', [sq(4, 0)]: 'x' }), sq(1, 1)), sq(0, 0));
    const afterPromotion = undoSession(promoted);
    expect(afterPromotion.engineState.board[geometry.index(1, 1)]).toBe(PIECE.ivoryMan);
  });

  it('refuses undo in the middle of a capture chain', () => {
    const midway = tap(
      tap(sessionFrom({ [sq(7, 1)]: 'o', [sq(6, 2)]: 'x', [sq(4, 4)]: 'x' }), sq(7, 1)),
      sq(5, 3),
    );
    const refused = undoSession(midway);

    expect(refused.engineState).toBe(midway.engineState);
    expect(refused.pendingPath).toEqual(midway.pendingPath);
    expect(refused.feedback).toEqual({
      kind: 'error',
      message: 'Finish the capture before undoing.',
    });
  });
});

describe('gameplay session: restart', () => {
  it('returns a fresh initial match with no history or temporary state', () => {
    const moved = tap(tap(createGameSession(), sq(7, 1)), sq(6, 2));
    const midway = tap(
      tap(sessionFrom({ [sq(7, 1)]: 'o', [sq(6, 2)]: 'x', [sq(4, 4)]: 'x' }), sq(7, 1)),
      sq(5, 3),
    );

    for (const session of [moved, midway]) {
      const fresh = restartSession();
      expect(fresh).not.toEqual(session);
      expect(fresh.engineState).toEqual(createInitialState(rules));
      expect(fresh.engineState.history).toHaveLength(0);
      expect(fresh.selected).toBeNull();
      expect(fresh.pendingPath).toEqual([]);
      expect(fresh.feedback).toBeNull();
    }
  });
});

describe('gameplay session: endings', () => {
  it('reports an elimination win', () => {
    const done = tap(
      tap(sessionFrom({ [sq(11, 1)]: 'o', [sq(10, 2)]: 'x' }), sq(11, 1)),
      sq(9, 3),
    );

    expect(done.engineState.status).toEqual({
      kind: 'win',
      winner: 'ivory',
      reason: 'all-captured',
    });
  });

  it('reports a blockade win', () => {
    const blocked = position(
      { [sq(0, 0)]: 'x', [sq(1, 1)]: 'o', [sq(2, 2)]: 'o' },
      { turn: 'ebony' },
    );

    expect(statusOf(blocked)).toEqual({ kind: 'win', winner: 'ivory', reason: 'no-moves' });
  });

  it('reports the immediate king-only draw', () => {
    const drawn = position({ [sq(9, 3)]: 'O', [sq(4, 8)]: 'X' });
    expect(drawn.status).toEqual({ kind: 'draw', reason: 'king-only' });
  });

  it('reports the quiet-move draw from the engine counter', () => {
    const drawn = position({ [sq(9, 3)]: 'O', [sq(4, 8)]: 'X', [sq(0, 4)]: 'x' }, { quietPlies: 50 });
    expect(drawn.status).toEqual({ kind: 'draw', reason: 'quiet-moves' });
  });

  it('ignores every tap once the match is finished', () => {
    const finished = createGameSession(
      position({ [sq(9, 3)]: 'O', [sq(4, 8)]: 'X' }),
    );

    expect(finished.engineState.status.kind).toBe('draw');
    expect(tap(finished, sq(9, 3))).toBe(finished);
    expect(tapSquare(finished, geometry.index(4, 8))).toBe(finished);
  });
});
