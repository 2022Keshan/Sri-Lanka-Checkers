import { canUndo, type Color, type GameStatus, type PieceCode } from '@core/index';

import {
  capturingSquares,
  destinationOptions,
  displayBoard,
  isCaptureRequired,
  isChainActive,
  pendingCaptures,
  selectableSquares,
  type GameSession,
} from '@state/gameSession';
import type { SquareHighlight } from './components/BoardSquare';
import { buildBoardViewModel, type BoardViewModel } from './viewModel';

export type MessageTone = 'neutral' | 'error' | 'success';

/** One line of guidance below the header. */
export interface GameMessage {
  readonly tone: MessageTone;
  readonly text: string;
}

/** A finished-match summary derived entirely from the engine status. */
export interface GameResult {
  readonly title: string;
  readonly detail: string;
  /** Winner for a win, or null for a draw. */
  readonly winner: Color | null;
}

export interface GameView extends BoardViewModel {
  /** Board as painted: mid-chain the moving piece sits at its landing. */
  readonly board: readonly PieceCode[];
  /** Visual state per engine square, decided here and painted by GameBoard. */
  readonly highlights: Readonly<Record<number, SquareHighlight>>;
  readonly turn: Color;
  readonly status: GameStatus;
  readonly result: GameResult | null;
  readonly message: GameMessage;
  readonly captureRequired: boolean;
  readonly chainActive: boolean;
  readonly canUndo: boolean;
}

const SIDE_NAME: Record<Color, string> = { ivory: 'Ivory', ebony: 'Ebony' };

function other(color: Color): Color {
  return color === 'ivory' ? 'ebony' : 'ivory';
}

/**
 * Turns the session into everything the screen paints.
 *
 * This module never decides legality. Selection, destinations, captures and the
 * status all come from the engine through the session; the view model only
 * chooses which pre-computed visual state belongs to each square.
 */
export function buildGameView(session: GameSession, computerTurn = false): GameView {
  const base = buildBoardViewModel(session.engineState);

  return {
    ...base,
    board: displayBoard(session),
    highlights: buildHighlights(session, computerTurn),
    turn: session.engineState.turn,
    status: session.engineState.status,
    result: buildGameResult(session.engineState.status),
    message: buildGameMessage(session),
    captureRequired: isCaptureRequired(session),
    chainActive: isChainActive(session),
    canUndo: canUndo(session.engineState),
  };
}

/**
 * Priority, lowest first: previous move, selectable pieces, selected piece,
 * destinations, the moving chain piece, then pieces awaiting removal.
 */
export function buildHighlights(
  session: GameSession,
  computerTurn = false,
): Readonly<Record<number, SquareHighlight>> {
  const highlights: Record<number, SquareHighlight> = {};

  if (session.lastMove !== null) {
    highlights[session.lastMove.from] = 'previous-origin';
    const destination = session.lastMove.path[session.lastMove.path.length - 1];
    if (destination !== undefined) {
      highlights[destination] = 'previous-destination';
    }
  }

  if ((computerTurn && session.selected === null) || session.engineState.status.kind !== 'active') {
    return highlights;
  }

  if (session.selected === null && !isChainActive(session)) {
    if (isCaptureRequired(session)) {
      for (const square of capturingSquares(session)) {
        highlights[square] = 'compulsory-capture';
      }
    } else {
      for (const square of selectableSquares(session)) {
        highlights[square] = 'selectable';
      }
    }
  }

  if (session.selected !== null && !isChainActive(session)) {
    highlights[session.selected] = 'selected';
  }

  for (const option of computerTurn ? [] : destinationOptions(session)) {
    highlights[option.square] = option.captures ? 'capture-destination' : 'legal-destination';
  }

  if (isChainActive(session)) {
    const landing = session.pendingPath[session.pendingPath.length - 1];
    if (landing !== undefined) {
      highlights[landing] = 'capture-chain';
    }
    for (const square of pendingCaptures(session)) {
      highlights[square] = 'pending-removal';
    }
  }

  return highlights;
}

/** Result copy for every approved ending, or null while the game is active. */
export function buildGameResult(status: GameStatus): GameResult | null {
  if (status.kind === 'win') {
    const loser = other(status.winner);
    return {
      title: `${SIDE_NAME[status.winner]} wins`,
      detail:
        status.reason === 'all-captured'
          ? `${SIDE_NAME[loser]} has no pieces left.`
          : `${SIDE_NAME[loser]} has no legal move.`,
      winner: status.winner,
    };
  }

  if (status.kind === 'draw') {
    return {
      title: 'Draw',
      detail:
        status.reason === 'king-only'
          ? 'Only kings remain on the board.'
          : '50 quiet plies passed without a capture or man move.',
      winner: null,
    };
  }

  return null;
}

/** One concise instruction, preferring feedback from the last action. */
export function buildGameMessage(session: GameSession): GameMessage {
  if (session.feedback !== null) {
    return {
      tone:
        session.feedback.kind === 'error'
          ? 'error'
          : session.feedback.kind === 'success'
            ? 'success'
            : 'neutral',
      text: session.feedback.message,
    };
  }

  if (session.engineState.status.kind !== 'active') {
    return { tone: 'neutral', text: 'Match complete.' };
  }

  if (isChainActive(session)) {
    return { tone: 'neutral', text: 'Continue the capture — tap a highlighted landing.' };
  }

  if (isCaptureRequired(session)) {
    return { tone: 'neutral', text: 'Capture required — select a highlighted piece.' };
  }

  return { tone: 'neutral', text: `${SIDE_NAME[session.engineState.turn]} to move.` };
}
