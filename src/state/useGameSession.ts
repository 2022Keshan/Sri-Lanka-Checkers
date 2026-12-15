import { tactile } from '../audio/tactile';
import { sounds, tapCues } from '../audio/sounds';
import { useCallback, useRef, useState } from 'react';

import type { Square, GameState, Move } from '@core/index';
import type { Difficulty } from '../ai/computer';

import {
  createGameSession,
  commitMove,
  restartSession,
  tapSquare,
  undoSession,
  type GameSession,
} from './gameSession';

export interface GameSessionController {
  readonly session: GameSession;
  readonly reply: (position: GameState, move: Move, presented?: boolean) => void;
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
    last: GameSession['lastMove'],
  ) => void,
  difficulty?: Difficulty,
  computerSide: GameState['turn'] = 'ebony',
  haptics = false,
): GameSessionController {
  const [session, setSession] = useState(() => initial ?? createGameSession());
  const latest = useRef(session);
  const commit = useCallback(
    (next: GameSession, restart = false) => {
      const before = latest.current.engineState;
      latest.current = next;
      setSession(next);
      if (before !== next.engineState) onCommit?.(before, next.engineState, restart, next.lastMove);
    },
    [onCommit],
  );
  const tap = useCallback(
    (square: Square) => {
      const before = latest.current;
      if (difficulty && before.engineState.turn === computerSide) return;
      const after = tapSquare(before, square);
      commit(after);
      const cues = tapCues(before, after);
      sounds.play(...cues);
      tactile(haptics, cues);
    },
    [commit, difficulty, computerSide, haptics],
  );
  const reply = useCallback(
    (position: GameState, move: Move, presented = false) => {
      const before = latest.current;
      if (
        !difficulty ||
        position !== before.engineState ||
        position.turn !== computerSide ||
        position.status.kind !== 'active'
      )
        return;
      const after = commitMove(before, move);
      commit(after);
      const cues = tapCues(before, after);
      if (move.captures.length > 1 && cues[0] === 'capture')
        cues.splice(0, 1, ...Array<'jump'>(presented ? 1 : move.captures.length).fill('jump'));
      sounds.play(...cues);
      tactile(haptics, cues);
    },
    [commit, difficulty, computerSide, haptics],
  );
  const undo = useCallback(() => {
    const before = latest.current;
    if (difficulty && computerSide === 'ivory' && before.engineState.ply <= 1) return;
    let next = undoSession(before);
    if (
      difficulty &&
      next.engineState !== before.engineState &&
      next.engineState.turn === computerSide
    )
      next = undoSession(next);
    commit(next);
  }, [commit, difficulty, computerSide]);
  const restart = useCallback(() => commit(restartSession(), true), [commit]);
  return { session, tapSquare: tap, undo, restart, reply };
}
