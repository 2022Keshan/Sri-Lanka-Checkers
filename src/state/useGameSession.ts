import { sounds, tapCues } from '../audio/sounds';
import { useCallback, useRef, useState } from 'react';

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

// Advance the ref synchronously so even batched presses see the last accepted
// action. Keep all sound outside React's replayable updater functions.
export function useGameSession(
  initial?: GameSession,
  onCommit?: (
    before: GameSession['engineState'],
    after: GameSession['engineState'],
    restart: boolean,
  ) => void,
): GameSessionController {
  const [session, setSession] = useState(() => initial ?? createGameSession());
  const latest = useRef(session);
  const commit = useCallback(
    (next: GameSession, restart = false) => {
      const before = latest.current.engineState;
      latest.current = next;
      setSession(next);
      if (before !== next.engineState) onCommit?.(before, next.engineState, restart);
    },
    [onCommit],
  );
  const tap = useCallback(
    (square: Square) => {
      const before = latest.current;
      const after = tapSquare(before, square);
      commit(after);
      sounds.play(...tapCues(before, after));
    },
    [commit],
  );
  const undo = useCallback(() => commit(undoSession(latest.current)), [commit]);
  const restart = useCallback(() => commit(restartSession(), true), [commit]);
  return { session, tapSquare: tap, undo, restart };
}
