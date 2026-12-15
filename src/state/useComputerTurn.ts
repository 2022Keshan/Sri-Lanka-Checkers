import { useEffect } from 'react';
import { AppState } from 'react-native';
import { legalMoves, type GameState, type Move } from '@core/index';
import { chooseMove, type Difficulty } from '../ai/computer';

export function useComputerTurn(
  position: GameState,
  difficulty: Difficulty | undefined,
  active: boolean,
  reply: ((position: GameState, move: Move) => void) | undefined,
) {
  useEffect(() => {
    if (
      !difficulty ||
      !reply ||
      !active ||
      position.turn !== 'ebony' ||
      position.status.kind !== 'active'
    )
      return;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let completed = false;
    function stop() {
      generation++;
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
          completed = true;
          reply(position, move);
        }
      }, 350);
    };
    const sub = AppState.addEventListener('change', (state) => schedule(state === 'active'));
    schedule(!AppState.currentState || AppState.currentState === 'active');
    return () => {
      stop();
      sub.remove();
    };
  }, [position, difficulty, active, reply]);
}
