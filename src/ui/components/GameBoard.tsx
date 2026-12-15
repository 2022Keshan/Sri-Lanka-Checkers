import { TravelLayer } from './TravelLayer';
import { transition, type Travel } from '../motion';
import type { GameSession } from '@state/gameSession';

import { memo, useRef, useLayoutEffect, useState, useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BoardGeometry, Move, PieceCode, Square } from '@core/index';
import { board as boardTokens, border, elevation, radius, spacing, wood } from '@theme/index';

import { BoardSquare, type SquareHighlight } from './BoardSquare';
import { WoodGrain } from './Texture';

export interface GameBoardProps {
  /**
   * Flat engine board: 144 piece codes in row-major order. The board never
   * builds a position of its own; it paints exactly what the engine supplies.
   * Any valid engine position is accepted, including empty and endgame boards.
   */
  presentation?: GameSession | undefined;
  hint?: Move | null | undefined;
  computerLast?: boolean;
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
 * The grid has a compact honey oak frame with a thin
 * gold inlay. The frame is composed of nested native Views; its total thickness
 * per side must stay equal to `board.frameInset` so sizing stays exact.
 *
 * Sizing: the grid side is always `cellSize * size`, an exact multiple of the
 * cell size, so rows and columns cannot drift away from the frame. `cellSize` is
 * computed from measured space by `computeBoardMetrics`.
 */
export const GameBoard = memo(function GameBoard({
  board,
  presentation,
  hint,
  computerLast,
  geometry,
  cellSize,
  highlights,
  onSquarePress,
  disabled = false,
  readOnly = false,
}: GameBoardProps) {
  const previous = useRef(presentation);
  const sequence = useRef(0);
  const [animation, setAnimation] = useState<{ travel: Travel; id: number } | null>(null);
  const done = useCallback(() => setAnimation(null), []);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = presentation;
    const travel = before && presentation && transition(before, presentation);
    setAnimation(travel ? { travel, id: ++sequence.current } : null);
  }, [presentation]);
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
    <View testID="board-frame" style={styles.frame}>
      <View style={styles.inlayRing}>
        <View style={styles.face}>
          <WoodGrain tone="teak" lines={5} />
          <View pointerEvents="none" style={styles.faceSheen} />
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
                    moving={animation?.travel.to === square}
                    marker={
                      hint?.from === square
                        ? 'start'
                        : hint?.path.includes(square)
                          ? String(hint.path.indexOf(square) + 1)
                          : computerLast && highlights?.[square] === 'previous-destination'
                            ? 'C'
                            : undefined
                    }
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
            {animation && (
              <TravelLayer
                key={animation.id}
                travel={animation.travel}
                cellSize={cellSize}
                done={done}
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    backgroundColor: boardTokens.frame,
    borderRadius: radius.md,
    padding: spacing.xxs,
    ...elevation.board,
  },
  inlayRing: {
    borderWidth: border.hairline,
    borderColor: wood.inlay,
    borderRadius: radius.sm,
    padding: 0,
  },
  face: {
    backgroundColor: boardTokens.frame,
    borderWidth: border.hairline,
    borderColor: wood.walnut,
    borderRadius: radius.sm,
    padding: 0,
  },
  faceSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: boardTokens.bevelLight,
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
