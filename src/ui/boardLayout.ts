import { board, layout } from '@theme/index';

/**
 * Total frame thickness around the grid per side: the nested walnut, gold and
 * teak layers in `GameBoard`. The screen subtracts this from the measured slot
 * so the framed board fits without clipping or overlapping the surrounding
 * panels. Keep it equal to `board.frameInset` so the contract stays honest.
 */
export const BOARD_FRAME_INSET = board.frameInset;

export interface BoardMetricsInput {
  /** Width of the slot the framed board must fit inside, in logical pixels. */
  readonly availableWidth: number;
  /** Height of the slot, in logical pixels. */
  readonly availableHeight: number;
  /** Number of rows and columns supplied by the engine geometry. */
  readonly boardSize: number;
  /** Upper bound for the grid side, independent of the slot. */
  readonly maxSide?: number;
  /** Frame thickness per side. Defaults to the real board frame. */
  readonly frameInset?: number;
}

export interface BoardMetrics {
  /** Whole logical pixels per cell, so every cell is identical and exact. */
  readonly cellSize: number;
  /** Grid side: always `cellSize * boardSize`, an exact multiple. */
  readonly side: number;
  /** Frame thickness used to fit the board inside the slot. */
  readonly frameInset: number;
}

/**
 * Derives a square board that fits the available space.
 *
 * Why whole logical pixels: each cell gets the same integer size and the grid
 * side is an exact multiple of it, so the final row and column always meet the
 * frame. Percentage or fractional cell sizes can accumulate device-pixel
 * rounding across twelve rows and leave a visible seam.
 */
export function computeBoardMetrics({
  availableWidth,
  availableHeight,
  boardSize,
  maxSide = layout.boardMaxWidth,
  frameInset = BOARD_FRAME_INSET,
}: BoardMetricsInput): BoardMetrics {
  const usableWidth = availableWidth - frameInset * 2;
  const usableHeight = availableHeight - frameInset * 2;
  const limit = Math.max(0, Math.min(usableWidth, usableHeight, maxSide));
  const cellSize = Math.max(1, Math.floor(limit / boardSize));

  return { cellSize, side: cellSize * boardSize, frameInset };
}
