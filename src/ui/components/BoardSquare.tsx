import { StyleSheet, View } from 'react-native';

import { colorOf, isKing, type PieceCode } from '@core/index';
import { board as boardTokens, border, elevation, layout } from '@theme/index';

import { Piece } from './Piece';

/** Visual highlight a square may carry. The engine decides which one applies. */
export type SquareHighlight =
  | 'none'
  | 'selected'
  | 'legal-destination'
  | 'capture-destination'
  | 'last-move';

export interface BoardSquareProps {
  /** Playable dark square or decorative light square. */
  readonly playable: boolean;
  /** Piece code in this square, or `PIECE.empty`. */
  readonly piece: PieceCode;
  /** Rendered width and height in logical pixels. */
  readonly cellSize: number;
  /** Algebraic square name, used for the test id and the label. */
  readonly name: string;
  /** Pre-computed visual state. Never derived from board rules here. */
  readonly highlight?: SquareHighlight;
}

const HIGHLIGHT_LABEL: Record<SquareHighlight, string> = {
  none: '',
  selected: ', selected',
  'legal-destination': ', legal destination',
  'capture-destination': ', capture destination',
  'last-move': ', previous move',
};

function describe(piece: PieceCode): string {
  const owner = colorOf(piece);
  if (owner === null) {
    return 'empty';
  }
  return `${owner} ${isKing(piece) ? 'king' : 'man'}`;
}

/**
 * One square on the 12 x 12 board.
 *
 * Purely presentational: it paints a cell and, if a piece code is supplied, a
 * `Piece`. It contains no geometry, legality or selection logic.
 */
export function BoardSquare({
  playable,
  piece,
  cellSize,
  name,
  highlight = 'none',
}: BoardSquareProps) {
  const owner = colorOf(piece);

  return (
    <View
      testID={`square-${name}`}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name}, ${playable ? 'dark' : 'light'} square, ${describe(piece)}${HIGHLIGHT_LABEL[highlight]}`}
      style={[
        styles.cell,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor: playable ? boardTokens.dark : boardTokens.light,
        },
      ]}
    >
      {highlight === 'last-move' ? (
        <View style={[styles.fill, { backgroundColor: boardTokens.lastMove }]} pointerEvents="none" />
      ) : null}
      {highlight === 'selected' ? (
        <View style={[styles.fill, styles.selected]} pointerEvents="none" />
      ) : null}
      {highlight === 'legal-destination' ? (
        <View
          style={[
            styles.dot,
            { width: cellSize * 0.24, height: cellSize * 0.24, backgroundColor: boardTokens.destinationDot },
          ]}
          pointerEvents="none"
        />
      ) : null}
      {highlight === 'capture-destination' ? (
        <View style={styles.captureRing} pointerEvents="none" />
      ) : null}
      {owner !== null ? (
        <Piece
          color={owner}
          king={isKing(piece)}
          size={Math.round(cellSize * layout.pieceScale)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: boardTokens.line,
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  selected: {
    borderWidth: border.thin,
    borderColor: boardTokens.frameEdge,
    backgroundColor: boardTokens.highlight,
  },
  dot: {
    position: 'absolute',
    borderRadius: 999,
    ...elevation.piece,
  },
  captureRing: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: border.thin,
    borderColor: boardTokens.frameEdge,
    borderRadius: 999,
  },
});
