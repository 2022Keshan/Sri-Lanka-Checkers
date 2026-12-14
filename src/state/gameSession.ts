/**
 * Offline two-player gameplay session (M5).
 *
 * The session is a small, immutable presentation layer over the engine. The
 * engine remains the only authority for legal moves, compulsory capture,
 * promotion, turn order, undo and endings; this module only remembers what the
 * player has tapped and asks the engine what may happen next.
 *
 * Capture chains are progressive: the session records the landing prefix the
 * player has chosen, filters the engine's complete legal chains by that prefix,
 * and calls `applyMove` exactly once when the prefix matches a complete chain.
 * The authoritative engine state is never modified while a chain is in flight.
 */

import {
  EngineError,
  PIECE,
  DEFAULT_RULES,
  applyMove,
  canUndo,
  colorOf,
  createInitialState,
  hasCaptureAvailable,
  legalMovesFrom,
  undo,
  type Color,
  type GameState,
  type Move,
  type PieceCode,
  type Square,
} from '@core/index';

export type FeedbackKind = 'info' | 'error' | 'success';

export interface GameFeedback {
  readonly kind: FeedbackKind;
  readonly message: string;
}

/** The last completed move, kept only so the board can mark it. */
export interface LastMove {
  readonly from: Square;
  readonly path: readonly Square[];
}

export interface GameSession {
  /** Authoritative engine state, updated only by a completed legal move. */
  readonly engineState: GameState;
  /** Piece origin the player is working from, or null. */
  readonly selected: Square | null;
  /** Capture landings already chosen in the current incomplete chain. */
  readonly pendingPath: readonly Square[];
  /** Origin of the piece currently mid-chain, or null outside a chain. */
  readonly chainFrom: Square | null;
  /** Previous completed move, or null after undo and at the start. */
  readonly lastMove: LastMove | null;
  /** One concise line of feedback for the player. */
  readonly feedback: GameFeedback | null;
}

const SIDE_NAME: Record<Color, string> = { ivory: 'Ivory', ebony: 'Ebony' };

export function createGameSession(
  engineState: GameState = createInitialState(DEFAULT_RULES),
): GameSession {
  return {
    engineState,
    selected: null,
    pendingPath: [],
    chainFrom: null,
    lastMove: null,
    feedback: null,
  };
}

/** True while a capture chain has been started but not committed. */
export function isChainActive(session: GameSession): boolean {
  return session.pendingPath.length > 0;
}

/** True when the side to move must capture (the engine decides this). */
export function isCaptureRequired(session: GameSession): boolean {
  return session.engineState.status.kind === 'active' && hasCaptureAvailable(session.engineState);
}

/** Piece currently being moved, including the temporary chain position. */
export function movingPiece(session: GameSession): PieceCode {
  const from = session.chainFrom ?? session.selected;
  if (from === null || session.engineState.status.kind !== 'active') {
    return PIECE.empty;
  }
  return session.engineState.board[from] ?? PIECE.empty;
}

/** Board as painted: mid-chain the moving piece appears at its landing. */
export function displayBoard(session: GameSession): readonly PieceCode[] {
  const source = session.engineState.board;
  if (!isChainActive(session)) {
    return source;
  }

  const from = session.chainFrom;
  const landing = session.pendingPath[session.pendingPath.length - 1];
  if (from === null || landing === undefined) {
    return source;
  }

  const board = [...source];
  board[landing] = board[from] ?? PIECE.empty;
  board[from] = PIECE.empty;
  return board;
}

/** Engine squares captured so far in the active chain. */
export function pendingCaptures(session: GameSession): readonly Square[] {
  if (!isChainActive(session)) {
    return [];
  }
  const sample = legalCandidates(session)[0];
  if (sample === undefined) {
    return [];
  }
  return sample.captures.slice(0, session.pendingPath.length);
}

/**
 * Own pieces that can capture right now. Empty unless a capture is compulsory,
 * because the engine only returns capturing moves while one exists.
 */
export function capturingSquares(session: GameSession): readonly Square[] {
  const { engineState } = session;
  if (!isCaptureRequired(session)) {
    return [];
  }

  const squares: Square[] = [];
  for (let index = 0; index < engineState.board.length; index += 1) {
    const piece = engineState.board[index] ?? PIECE.empty;
    if (colorOf(piece) !== engineState.turn) {
      continue;
    }
    const moves = legalMovesFrom(engineState, index as Square);
    if (moves.some((move) => move.captures.length > 0)) {
      squares.push(index as Square);
    }
  }
  return squares;
}

/** Complete legal moves still compatible with the chosen capture prefix. */
export function legalCandidates(session: GameSession): readonly Move[] {
  if (session.selected === null || session.engineState.status.kind !== 'active') {
    return [];
  }
  const moves = legalMovesFrom(session.engineState, session.selected);
  if (session.pendingPath.length === 0) {
    return moves;
  }
  return moves.filter((move) => matchesPrefix(move, session.pendingPath));
}

export interface DestinationOption {
  readonly square: Square;
  readonly captures: boolean;
}

/**
 * Squares the player may tap next, in display order. During a capture chain
 * this is the next landing of every remaining complete chain.
 */
export function destinationOptions(session: GameSession): readonly DestinationOption[] {
  const step = session.pendingPath.length;
  const seen = new Set<number>();
  const options: DestinationOption[] = [];

  for (const move of legalCandidates(session)) {
    if (move.path.length <= step) {
      continue;
    }
    const square = move.path[step];
    if (square === undefined || seen.has(square)) {
      continue;
    }
    seen.add(square);
    options.push({ square, captures: move.captures.length > 0 });
  }

  return options;
}

/** Next landing squares only, for highlighting. */
export function nextDestinations(session: GameSession): readonly Square[] {
  return destinationOptions(session).map((option) => option.square);
}

/** Squares whose pieces have at least one legal move for the side to move. */
export function selectableSquares(session: GameSession): readonly Square[] {
  const { engineState } = session;
  if (engineState.status.kind !== 'active') {
    return [];
  }

  const squares: Square[] = [];
  for (let index = 0; index < engineState.board.length; index += 1) {
    const piece = engineState.board[index] ?? PIECE.empty;
    if (colorOf(piece) !== engineState.turn) {
      continue;
    }
    if (legalMovesFrom(engineState, index as Square).length > 0) {
      squares.push(index as Square);
    }
  }
  return squares;
}

/**
 * Handles one square tap. Pure: returns the next session, or the same session
 * with a feedback line when the tap changes nothing.
 */
export function tapSquare(session: GameSession, square: Square): GameSession {
  const { engineState } = session;
  if (engineState.status.kind !== 'active') {
    return session;
  }

  if (isChainActive(session)) {
    return advanceChain(session, square);
  }

  if (session.selected !== null) {
    return tapWithSelection(session, square);
  }

  return tapWithoutSelection(session, square);
}

/** Restores the previous completed state through the engine. */
export function undoSession(session: GameSession): GameSession {
  if (isChainActive(session)) {
    return withFeedback(session, 'error', 'Finish the capture before undoing.');
  }
  if (!canUndo(session.engineState)) {
    return session;
  }

  return {
    ...session,
    engineState: undo(session.engineState),
    selected: null,
    pendingPath: [],
    chainFrom: null,
    lastMove: null,
    feedback: { kind: 'info', message: 'Move undone.' },
  };
}

/** Fresh match with no history from the previous one. */
export function restartSession(): GameSession {
  return createGameSession(createInitialState(DEFAULT_RULES));
}

function tapWithoutSelection(session: GameSession, square: Square): GameSession {
  const { engineState } = session;
  const piece = engineState.board[square] ?? PIECE.empty;
  const owner = colorOf(piece);

  if (owner === engineState.turn) {
    if (legalMovesFrom(engineState, square).length === 0) {
      return withFeedback(session, 'error', noMoveMessage(session));
    }
    return {
      ...session,
      selected: square,
      pendingPath: [],
      chainFrom: null,
      feedback: null,
    };
  }

  if (owner !== null) {
    return withFeedback(
      session,
      'error',
      `That is an ${SIDE_NAME[owner].toLowerCase()} piece. ${SIDE_NAME[engineState.turn]} moves next.`,
    );
  }

  if (isCaptureRequired(session)) {
    return withFeedback(session, 'error', 'Capture is compulsory. Choose a capturing piece.');
  }
  return withFeedback(session, 'error', 'Select a piece first.');
}

function tapWithSelection(session: GameSession, square: Square): GameSession {
  const { engineState, selected } = session;
  if (selected === null) {
    return session;
  }

  if (destinationOptions(session).some((option) => option.square === square)) {
    return chooseLanding(session, square);
  }

  if (square === selected) {
    return {
      ...session,
      selected: null,
      pendingPath: [],
      chainFrom: null,
      feedback: null,
    };
  }

  const piece = engineState.board[square] ?? PIECE.empty;
  const owner = colorOf(piece);

  if (owner === engineState.turn) {
    if (legalMovesFrom(engineState, square).length === 0) {
      return withFeedback(session, 'error', noMoveMessage(session));
    }
    return {
      ...session,
      selected: square,
      pendingPath: [],
      chainFrom: null,
      feedback: null,
    };
  }

  if (owner !== null) {
    return withFeedback(session, 'error', 'That piece belongs to the other side.');
  }

  return withFeedback(
    session,
    'error',
    isCaptureRequired(session)
      ? 'Capture is compulsory. Continue with a captured piece.'
      : 'That square is not a legal destination.',
  );
}

function advanceChain(session: GameSession, square: Square): GameSession {
  if (!destinationOptions(session).some((option) => option.square === square)) {
    return withFeedback(session, 'error', 'Continue the capture with a highlighted square.');
  }
  return chooseLanding(session, square);
}

function chooseLanding(session: GameSession, landing: Square): GameSession {
  const prefix = [...session.pendingPath, landing];
  const candidates = legalCandidates(session).filter((move) => matchesPrefix(move, prefix));
  const complete = candidates.find((move) => move.path.length === prefix.length);

  if (complete !== undefined) {
    return commitMove(session, complete);
  }
  if (candidates.length === 0) {
    return withFeedback(session, 'error', 'That landing does not continue the capture.');
  }

  return {
    ...session,
    pendingPath: prefix,
    chainFrom: session.chainFrom ?? session.selected,
    feedback: { kind: 'info', message: 'Continue the capture.' },
  };
}

function commitMove(session: GameSession, move: Move): GameSession {
  const mover = session.engineState.turn;
  try {
    const next = applyMove(session.engineState, move);
    return {
      engineState: next,
      selected: null,
      pendingPath: [],
      chainFrom: null,
      lastMove: { from: move.from, path: [...move.path] },
      feedback: move.promotes
        ? { kind: 'success', message: `${SIDE_NAME[mover]} promoted to Dama.` }
        : null,
    };
  } catch (error) {
    const message =
      error instanceof EngineError
        ? friendlyEngineError(error.code)
        : 'That move could not be played.';
    return { ...session, feedback: { kind: 'error', message } };
  }
}

function noMoveMessage(session: GameSession): string {
  return isCaptureRequired(session)
    ? 'Capture is compulsory. Select a piece that can capture.'
    : 'That piece has no legal move.';
}

function friendlyEngineError(code: string): string {
  switch (code) {
    case 'NOT_YOUR_PIECE':
      return 'That piece belongs to the other side.';
    case 'GAME_OVER':
      return 'The game has already finished.';
    case 'NOTHING_TO_UNDO':
      return 'There is no move to undo.';
    case 'ILLEGAL_MOVE':
      return 'That move is not allowed.';
    default:
      return 'That move could not be played.';
  }
}

function matchesPrefix(move: Move, prefix: readonly Square[]): boolean {
  if (prefix.length > move.path.length) {
    return false;
  }
  for (let index = 0; index < prefix.length; index += 1) {
    if (move.path[index] !== prefix[index]) {
      return false;
    }
  }
  return true;
}

function withFeedback(
  session: GameSession,
  kind: FeedbackKind,
  message: string,
): GameSession {
  return { ...session, feedback: { kind, message } };
}
