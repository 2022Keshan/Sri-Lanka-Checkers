import {
  applyMove,
  deserialize,
  legalMoves,
  legalMovesFrom,
  serialize,
  type GameState,
  type Square,
} from '@core/index';
import { createGameSession, type LastMove } from './gameSession';
import type { Result } from './history';

export const pathCode = (move: LastMove) => [move.from, ...move.path].join('.');
export function pack(final: GameState, paths: string[] = []) {
  const frames = [...final.history, final];
  const initial = serialize({ ...frames[0]!, rules: final.rules, history: [] });
  const codes: string[] = [];
  for (let i = 0; i < final.ply; i++) {
    if (paths[i]) {
      codes.push(paths[i]!);
      continue;
    }
    // Legacy saves have snapshots only. Reject ambiguous paths.
    const state = { ...frames[i]!, history: [], rules: final.rules };
    const possible = legalMoves(state).filter((move) => {
      const next = applyMove(state, move);
      return next.board.every((p, j) => p === frames[i + 1]!.board[j]);
    });
    if (possible.length !== 1) return null;
    codes.push(pathCode(possible[0]!));
  }
  const data = initial + '|' + codes.join(',');
  return data.length <= 6000 ? data : null;
}
export function unpack(row: Result) {
  if (!row.replay) return null;
  try {
    const [raw, steps, extra] = row.replay.split('|');
    if (extra !== undefined) return null;
    let engine = deserialize(raw!);
    if (engine.ply !== 0) return null;
    const frames = [createGameSession(engine)];
    for (const code of steps!.split(',')) {
      const move = legalMovesFrom(engine, Number(code.split('.')[0]) as Square).find(
        (m) => pathCode(m) === code,
      );
      if (!move) return null;
      // Frames already own the timeline. Avoid retaining a second undo stack per frame.
      engine = applyMove({ ...engine, history: [] }, move);
      frames.push({ ...createGameSession(engine), lastMove: move });
    }
    const end = engine.status;
    if (
      engine.ply !== row.turns ||
      end.kind === 'active' ||
      end.reason !== row.reason ||
      (end.kind === 'win' ? end.winner : null) !== row.winner
    )
      return null;
    return frames;
  } catch {
    return null;
  }
}
