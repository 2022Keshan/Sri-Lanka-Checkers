import { useCallback, useState } from 'react';

import type { Square } from '@core/index';

import {
  createGameSession,
  restartSession,
  tapSquare,
  undoSession,
  type GameSession,
} from './gameSession';

export interface GameSessionController {
  readonly session: GameSession;
  /** Reports one board tap; the pure session decides what it means. */
  readonly tapSquare: (square: Square) => void;
  /** Restores the previous completed state through the engine. */
  readonly undo: () => void;
  /** Starts a fresh match and drops the previous history. */
  readonly restart: () => void;
}

/**
 * React binding for the pure gameplay session.
 *
 * Every action uses a functional update, so rapid repeated taps always build on
 * the latest state instead of a stale render. React state is the only storage;
 * nothing is persisted, by design for M5.
 */
export function useGameSession(initial?: GameSession): GameSessionController {
  const [session, setSession] = useState<GameSession>(() => initial ?? createGameSession());

  const tap = useCallback((square: Square) => {
    setSession((current) => tapSquare(current, square));
  }, []);

  const undo = useCallback(() => {
    setSession((current) => undoSession(current));
  }, []);

  const restart = useCallback(() => {
    setSession(() => restartSession());
  }, []);

  return { session, tapSquare: tap, undo, restart };
}
