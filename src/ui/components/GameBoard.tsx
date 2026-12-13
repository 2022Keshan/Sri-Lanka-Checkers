import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BoardGeometry, PieceCode, Square } from '@core/index';
import { board as boardTokens, border, elevation, radius, spacing } from '@theme/index';

import { BoardSquare, type SquareHighlight } from './BoardSquare';

export interface GameBoardProps {
  /**
   * Flat engine board: 144 piece codes in row-major order. The board never
   * builds a position of its own; it paints exactly what the engine supplies.
   * Any valid engine position is accepted, including empty and endgame boards.
   */
  readonly board: readonly PieceCode[];
  /** Engine geometry helper, so the UI never does its own square arithmetic. */
  readonly geometry: BoardGeometry;
  /** Width and height of one cell in logical pixels. */
  readonly cellSize: number;
  /**
   * Optional per-square visual states, keyed by engine square index. Values are
   * decided by a future controller; this component only paints them.
   */
  readonly highlights?: Readonly<Record<number, SquareHighlight>>;
  /**
   * Called with the engine index of a playable square when it is tapped.
   * The board never moves, selects or validates anything by itself.
   */
  readonly onSquarePress?: ((square: Square) => void) | undefined;
  /** Temporarily inactive board: paints normally but accepts no taps. */
  readonly disabled?: boolean;
  /** Display-only board: paints normally but accepts no taps. */
  readonly readOnly?: boolean;
}

/**
 * Production 12 x 12 board renderer.
 *
 * Every square is addressed through `geometry`, so the mapping from array index
 * to board position lives in one place. The component accepts any engine board,
 * including partially occupied, mid-game and terminal positions. It performs no
 * move generation, legality or status work and never mutates the supplied board.
 *
 * Sizing: the grid side is always `cellSize * size`, an exact multiple of the
 * cell size, so rows and columns cannot drift away from the frame. `cellSize` is
 * computed from measured space by `computeBoardMetrics`.
 */
export function GameBoard({
  board,
  geometry,
  cellSize,
  highlights,
  onSquarePress,
  disabled = false,
  readOnly = false,
}: GameBoardProps) {
  const side = cellSize * geometry.size;
  const boardInteractive = onSquarePress !== undefined && !disabled && !readOnly;
  const mode = disabled ? ', disabled' : readOnly ? ', read only' : '';

  const rows = useMemo(
    () =>
      Array.from({ length: geometry.size }, (_, row) =>
        Array.from({ length: geometry.size }, (_, col) => geometry.index(row, col)),
      ),
    [geometry],
  );

  return (
    <View style={styles.frame}>
      <View
        testID="game-board"
        accessible={false}
        accessibilityRole="image"
        accessibilityLabel={`${geometry.size} by ${geometry.size} checkers board, ivory at the bottom${mode}`}
        style={[styles.grid, { width: side, height: side }]}
      >
        {rows.map((squares, row) => (
          <View key={`row-${row}`} style={styles.row} testID={`board-row-${row}`}>
            {squares.map((square) => (
              <BoardSquare
                key={`cell-${square}`}
                square={square}
                playable={geometry.isPlayable(square)}
                piece={board[square] ?? 0}
                cellSize={cellSize}
                name={geometry.name(square)}
                highlight={highlights?.[square] ?? 'none'}
                onPress={
                  boardInteractive && geometry.isPlayable(square) ? onSquarePress : undefined
                }
                disabled={disabled}
                readOnly={readOnly}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: boardTokens.frame,
    borderRadius: radius.sm,
    borderWidth: border.thin,
    borderColor: boardTokens.frameEdge,
    padding: spacing.xxs,
    ...elevation.board,
  },
  grid: {
    overflow: 'hidden',
    borderRadius: radius.sm / 2,
    backgroundColor: boardTokens.light,
  },
  row: {
    flexDirection: 'row',
  },
});

