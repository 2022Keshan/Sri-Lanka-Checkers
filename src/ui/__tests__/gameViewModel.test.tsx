import type { GameStatus, Square } from '@core/index';
import {
  createGameSession,
  tapSquare,
  type GameSession,
} from '@state/gameSession';

import {
  buildGameMessage,
  buildGameResult,
  buildGameView,
} from '../gameViewModel';
import { fixtureSession, squareIndex, squareName } from './gameFixtures';

const B5 = squareIndex(7, 1);
const C6 = squareIndex(6, 2);

function tap(session: GameSession, index: number): GameSession {
  return tapSquare(session, index as Square);
}

describe('game view model', () => {
  it('marks every legal opening piece as selectable', () => {
    const view = buildGameView(createGameSession());

    expect(view.message).toEqual({ tone: 'neutral', text: 'Ivory to move.' });
    expect(view.highlights[B5]).toBe('selectable');
    expect(Object.values(view.highlights).filter((state) => state === 'selectable').length).toBeGreaterThan(0);
  });

  it('shows the selection and its destinations', () => {
    const view = buildGameView(tap(createGameSession(), B5));

    expect(view.highlights[B5]).toBe('selected');
    expect(view.highlights[C6]).toBe('legal-destination');
  });

  it('marks compulsory captures and explains them', () => {
    const view = buildGameView(
      fixtureSession({ [squareName(7, 1)]: 'o', [squareName(6, 2)]: 'x' }),
    );

    expect(view.captureRequired).toBe(true);
    expect(view.highlights[B5]).toBe('compulsory-capture');
    expect(view.highlights[squareIndex(5, 3)]).toBeUndefined();
    expect(view.message.text).toMatch(/Capture required/);
  });

  it('paints the chain piece, pending removals and capture landings', () => {
    const session = tap(
      tap(
        fixtureSession({
          [squareName(7, 1)]: 'o',
          [squareName(6, 2)]: 'x',
          [squareName(4, 4)]: 'x',
        }),
        B5,
      ),
      squareIndex(5, 3),
    );
    const view = buildGameView(session);

    expect(view.chainActive).toBe(true);
    expect(view.board[squareIndex(5, 3)]).toBe(1);
    expect(view.board[B5]).toBe(0);
    expect(view.highlights[squareIndex(5, 3)]).toBe('capture-chain');
    expect(view.highlights[C6]).toBe('pending-removal');
    expect(view.highlights[squareIndex(3, 5)]).toBe('capture-destination');
    expect(view.message.text).toMatch(/Continue the capture/);
  });

  it('marks the previous move on both squares', () => {
    const view = buildGameView(tap(tap(createGameSession(), B5), C6));

    expect(view.highlights[B5]).toBe('previous-origin');
    expect(view.highlights[C6]).toBe('previous-destination');
    expect(view.turn).toBe('ebony');
    expect(view.canUndo).toBe(true);
  });

  it('keeps the pending removal visibly stronger than the previous move', () => {
    const fixture = fixtureSession({
      [squareName(7, 1)]: 'o',
      [squareName(6, 2)]: 'x',
      [squareName(4, 4)]: 'x',
    });
    const withHistory: GameSession = {
      ...fixture,
      lastMove: { from: B5, path: [C6] },
    };

    const view = buildGameView(tap(tap(withHistory, B5), squareIndex(5, 3)));

    expect(view.highlights[C6]).toBe('pending-removal');
    expect(view.highlights[B5]).toBe('previous-origin');
  });

  it('derives every approved result from the engine status', () => {
    expect(
      buildGameResult({ kind: 'win', winner: 'ivory', reason: 'all-captured' }),
    ).toEqual({
      title: 'Ivory wins',
      detail: 'Ebony has no pieces left.',
      winner: 'ivory',
    });
    expect(
      buildGameResult({ kind: 'win', winner: 'ebony', reason: 'no-moves' }),
    ).toEqual({
      title: 'Ebony wins',
      detail: 'Ivory has no legal move.',
      winner: 'ebony',
    });
    expect(buildGameResult({ kind: 'draw', reason: 'king-only' })).toEqual({
      title: 'Draw',
      detail: 'Only kings remain on the board.',
      winner: null,
    });
    expect(buildGameResult({ kind: 'draw', reason: 'quiet-moves' })).toEqual({
      title: 'Draw',
      detail: '50 quiet plies passed without a capture or man move.',
      winner: null,
    });
    expect(buildGameResult({ kind: 'active' })).toBeNull();
  });

  it('falls back to a match-complete message when the engine has ended', () => {
    const done: GameStatus = { kind: 'win', winner: 'ivory', reason: 'no-moves' };
    const session = createGameSession();

    expect(buildGameMessage({ ...session, engineState: { ...session.engineState, status: done } })).toEqual({
      tone: 'neutral',
      text: 'Match complete.',
    });
  });

  it('keeps only the previous-move marks on a finished board', () => {
    const session = createGameSession();
    const finished = fixtureSession({ [squareName(9, 3)]: 'O', [squareName(4, 8)]: 'X' });
    const view = buildGameView({
      ...finished,
      lastMove: { from: squareIndex(9, 3), path: [squareIndex(4, 8)] },
    });

    expect(view.result?.title).toBe('Draw');
    expect(view.highlights[squareIndex(9, 3)]).toBe('previous-origin');
    expect(view.highlights[squareIndex(4, 8)]).toBe('previous-destination');
    expect(Object.keys(view.highlights)).toHaveLength(2);
    expect(session.engineState.status.kind).toBe('active');
  });
});
