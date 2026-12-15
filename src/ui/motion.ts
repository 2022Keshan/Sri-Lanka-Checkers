import { isKing, type PieceCode } from '@core/index';
import type { GameSession } from '@state/gameSession';

export function transition(before: GameSession, after: GameSession) {
  const committed = after.engineState.ply === before.engineState.ply + 1;
  const step =
    after.engineState === before.engineState &&
    after.pendingPath.length === before.pendingPath.length + 1;
  if (!committed && !step) return null;
  const path = committed ? after.lastMove?.path : after.pendingPath;
  const to = path?.at(-1);
  const from = path?.at(-2) ?? (committed ? after.lastMove?.from : after.chainFrom);
  if (from == null || to == null) return null;
  const old = before.engineState.board;
  const board = after.engineState.board;
  const origin = committed ? after.lastMove!.from : after.chainFrom!;
  const piece = old[origin]!;
  const removed: { square: number; piece: PieceCode }[] = [];
  if (committed)
    old.forEach((p, i) => {
      if (p && i !== origin && !board[i]) removed.push({ square: i, piece: p });
    });
  return {
    from,
    to,
    piece,
    removed,
    promotion: committed && !isKing(piece) && isKing(board[to]!),
    distance: Math.abs(Math.floor(from / 12) - Math.floor(to / 12)),
  };
}
export type Travel = NonNullable<ReturnType<typeof transition>>;
