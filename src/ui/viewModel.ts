import { colorOf, createGeometry, type BoardGeometry, type Color, type GameState } from '@core/index';

/** Presentation-only material count for the player panels. */
export interface SideMaterial {
  readonly remaining: number;
  readonly captured: number;
}

export interface BoardViewModel {
  readonly geometry: BoardGeometry;
  readonly ivory: SideMaterial;
  readonly ebony: SideMaterial;
}

/**
 * Turns an engine state into the small amount of display data the screen needs.
 *
 * This is presentation bookkeeping only. It never decides legality, promotion,
 * draws or winners, and the endings always come from `state.status`.
 */
export function buildBoardViewModel(state: GameState): BoardViewModel {
  const geometry = createGeometry(state.rules);
  const remaining: Record<Color, number> = { ivory: 0, ebony: 0 };

  for (const piece of state.board) {
    const owner = colorOf(piece);
    if (owner !== null) {
      remaining[owner] += 1;
    }
  }

  return {
    geometry,
    ivory: { remaining: remaining.ivory, captured: state.captured.ivory },
    ebony: { remaining: remaining.ebony, captured: state.captured.ebony },
  };
}
