import { tactile } from '../audio/tactile';
import { sounds } from '../audio/sounds';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { legalMoves, type GameState, type Move } from '@core/index';
import { chooseMove, type Difficulty } from '../ai/computer';

export function useComputerTurn(
  position: GameState,
  difficulty: Difficulty | undefined,
  active: boolean,
  reply: ((position: GameState, move: Move, presented?: boolean) => void) | undefined,
  computerSide: GameState['turn'] = 'ebony',
  haptics = false,
) {
  const [frame, setFrame] = useState<{ position: GameState; move: Move; step: number } | null>(
    null,
  );
  useEffect(() => {
    if (
      !difficulty ||
      !reply ||
      !active ||
      position.turn !== computerSide ||
      position.status.kind !== 'active'
    )
      return;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let completed = false;
    function stop() {
      generation++;
      setFrame(null);
      clearTimeout(timer);
    }
    const schedule = (foreground: boolean) => {
      stop();
      if (!foreground || completed) return;
      const token = generation;
      const cancelled = () => token !== generation;
      timer = setTimeout(async () => {
        const move = await chooseMove(position, difficulty, { cancelled }).catch(() =>
          cancelled() ? null : legalMoves(position)[0],
        );
        if (move && !cancelled()) {
          const present = (step: number) => {
            if (cancelled()) return;
            if (move.captures.length > 1 && step < move.path.length) {
              setFrame({ position, move, step });
              if (step > 0) {
                sounds.play('jump');
                tactile(haptics, ['jump']);
              }
              timer = setTimeout(() => present(step + 1), 280);
              return;
            }
            completed = true;
            setFrame(null);
            reply(position, move, true);
          };
          present(0);
        }
      }, 350);
    };
    const sub = AppState.addEventListener('change', (state) => schedule(state === 'active'));
    schedule(!AppState.currentState || AppState.currentState === 'active');
    return () => {
      stop();
      sub.remove();
    };
  }, [position, difficulty, active, reply, computerSide, haptics]);
  return active && frame?.position === position ? frame : null;
}
