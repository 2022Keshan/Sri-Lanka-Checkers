/**
 * Game status detection (M3.5).
 *
 * Precedence (per approved rules):
 * 1. Elimination win (opponent has no remaining pieces)
 * 2. Blockade win (side to move has no legal moves)
 * 3. Immediate king-only draw (no men remaining on either side)
 * 4. Quiet-moves draw (25 moves per side = 50 plies without capture or man move)
 * 5. Active
 */

import { colorOf } from './board';
import { legalMoves } from './movegen';
import { PIECE, type Color, type GameState, type GameStatus } from './types';

export function opponent(color: Color): Color {
  return color === 'ivory' ? 'ebony' : 'ivory';
}

export function statusOf(state: GameState): GameStatus {
  let ivoryCount = 0;
  let ebonyCount = 0;
  let ivoryMen = 0;
  let ebonyMen = 0;

  for (const piece of state.board) {
    const color = colorOf(piece);
    if (color === 'ivory') {
      ivoryCount += 1;
      if (piece === PIECE.ivoryMan) {
        ivoryMen += 1;
      }
    } else if (color === 'ebony') {
      ebonyCount += 1;
      if (piece === PIECE.ebonyMan) {
        ebonyMen += 1;
      }
    }
  }

  if (ivoryCount === 0) {
    return Object.freeze({ kind: 'win', winner: 'ebony', reason: 'all-captured' });
  }
  if (ebonyCount === 0) {
    return Object.freeze({ kind: 'win', winner: 'ivory', reason: 'all-captured' });
  }

  if (legalMoves(state).length === 0) {
    return Object.freeze({
      kind: 'win',
      winner: opponent(state.turn),
      reason: 'no-moves',
    });
  }

  if (state.rules.endings.immediateKingVsKingDraw && ivoryMen === 0 && ebonyMen === 0) {
    return Object.freeze({ kind: 'draw', reason: 'king-only' });
  }

  const maxQuietPlies = state.rules.endings.drawAfterQuietMovesPerSide * 2;
  if (state.quietPlies >= maxQuietPlies) {
    return Object.freeze({ kind: 'draw', reason: 'quiet-moves' });
  }

  return Object.freeze({ kind: 'active' });
}
