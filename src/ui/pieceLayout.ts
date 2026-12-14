import { layout } from '@theme/index';

/**
 * Pure geometry for one board piece.
 *
 * The piece is drawn with native Views, so every sub-element (rim, rings, core,
 * crown) is sized from the body diameter. Keeping that arithmetic here means the
 * component stays a thin paint layer and the proportions can be tested at every
 * cell size the board supports.
 */

/**
 * Smallest body diameter the renderer will draw, in logical pixels. Smaller
 * cells are clamped so the piece never collapses to a dot.
 */
export const PIECE_MIN_DIAMETER = 8;

/**
 * Below this diameter the engraved rings are skipped: at 13 dp and less they
 * merge into a muddy blob instead of reading as concentric carving.
 */
export const PIECE_RING_MIN_DIAMETER = 14;

/** The crown may rise at most this far above its resting position. */
export const CROWN_MAX_OFFSET = 3;

export interface PieceMetrics {
  /** Final body diameter after clamping, always a whole number. */
  readonly diameter: number;
  /** Border thickness of the body rim. */
  readonly rimWidth: number;
  /** Diameter of the outer engraved ring. */
  readonly ringOuter: number;
  /** Diameter of the inner engraved ring. */
  readonly ringInner: number;
  /** Diameter of the raised centre. */
  readonly coreSize: number;
  /** Whether the two engraved rings are large enough to paint. */
  readonly showRings: boolean;
  /** Width of the crown bar. */
  readonly crownWidth: number;
  /** Height of the crown bar. */
  readonly crownBarHeight: number;
  /** Height of one crown point. */
  readonly crownStud: number;
  /** Width of one crown point, narrowed so three points always fit the bar. */
  readonly crownPointWidth: number;
  /** How far the crown rides above centre. */
  readonly crownOffset: number;
  /** Diameter of the soft upper-edge highlight. */
  readonly edgeLightSize: number;
  /** Border thickness of the upper-edge highlight. */
  readonly edgeLightBorder: number;
  /** Border thickness of the outer engraved ring. */
  readonly ringOuterBorder: number;
  /** Border thickness of the inner engraved ring. */
  readonly ringInnerBorder: number;
}

/**
 * Derives every piece sub-element from a requested diameter.
 *
 * Values are rounded to whole logical pixels except the edge highlight, which
 * stays fractional so its arc follows the circular rim smoothly. The result is
 * deterministic: the same diameter always paints the same piece.
 */
export function computePieceMetrics(requestedSize: number): PieceMetrics {
  const diameter = Math.max(Math.round(requestedSize), PIECE_MIN_DIAMETER);
  const crownWidth = Math.round(diameter * 0.38);
  const crownStud = Math.max(2, Math.round(diameter * 0.09));

  return {
    diameter,
    rimWidth: Math.max(1, Math.round(diameter * 0.07)),
    ringOuter: Math.round(diameter * 0.72),
    ringInner: Math.round(diameter * 0.5),
    coreSize: Math.round(diameter * 0.3),
    showRings: diameter >= PIECE_RING_MIN_DIAMETER,
    crownWidth,
    crownBarHeight: Math.max(2, Math.round(diameter * 0.07)),
    crownStud,
    // Three fixed-width points must share the bar; narrow them rather than let
    // them overhang on the smallest cells.
    crownPointWidth: Math.max(1, Math.min(crownStud, Math.floor(crownWidth / 3))),
    crownOffset: Math.max(1, Math.min(CROWN_MAX_OFFSET, Math.round(diameter * 0.05))),
    edgeLightSize: diameter * 0.82,
    edgeLightBorder: Math.max(1, Math.round(diameter * 0.03)),
    ringOuterBorder: Math.max(1, Math.round(diameter * 0.025)),
    ringInnerBorder: Math.max(1, Math.round(diameter * 0.02)),
  };
}

/**
 * Body diameter for a board cell: a fixed fraction of the cell, so the square
 * keeps a visible wooden margin around the piece at every board size.
 *
 * The fraction lives in `layout.pieceScale`; the minimum keeps the piece
 * visible on the smallest cells, and the cap keeps it inside the cell even if a
 * future scale token grows.
 */
export function pieceDiameterForCell(
  cellSize: number,
  scale: number = layout.pieceScale,
): number {
  const scaled = Math.round(cellSize * scale);
  const capped = Math.min(scaled, Math.max(0, Math.round(cellSize) - 2));
  return Math.max(PIECE_MIN_DIAMETER, capped);
}
