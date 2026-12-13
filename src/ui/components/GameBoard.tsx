import { StyleSheet, View } from 'react-native';

import type { BoardGeometry, PieceCode } from '@core/index';
import { board as boardTokens, border, elevation, radius, spacing } from '@theme/index';

import { BoardSquare, type SquareHighlight } from './BoardSquare';

export interface GameBoardProps {
  /**
   * Flat engine board: 144 piece codes in row-major order. The board never
   * builds a position of its own; it paints exactly what the engine supplies.
   */
  readonly board: readonly PieceCode[];
  /** Engine geometry helper, so the UI never does its own square arithmetic. */
  readonly geometry: BoardGeometry;
  /** Width and height of one cell in logical pixels. */
  readonly cellSize: number;
  /** Optional per-square highlights, keyed by square index, from a controller. */
  readonly highlights?: Readonly<Record<number, SquareHighlight>>;
}

/**
 * Static 12 x 12 board renderer.
 *
 * Every square is addressed through `geometry`, so the mapping from array index
 * to board position lives in one place. This component performs no move
 * generation, legality or status work.
 */
export function GameBoard({ board, geometry, cellSize, highlights }: GameBoardProps) {
  const side = cellSize * geometry.size;

  return (
    <View style={[styles.frame, { padding: spacing.xs }]}>
      <View
        testID="game-board"
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${geometry.size} by ${geometry.size} checkers board, ivory at the bottom`}
        style={[styles.grid, { width: side, height: side }]}
      >
        {Array.from({ length: geometry.size }, (_, row) => (
          <View key={`row-${row}`} style={styles.row} testID={`board-row-${row}`}>
            {Array.from({ length: geometry.size }, (_, col) => {
              const square = geometry.index(row, col);
              return (
                <BoardSquare
                  key={`cell-${row}-${col}`}
                  playable={geometry.isPlayable(square)}
                  piece={board[square] ?? 0}
                  cellSize={cellSize}
                  name={geometry.name(square)}
                  highlight={highlights?.[square] ?? 'none'}
                />
              );
            })}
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
