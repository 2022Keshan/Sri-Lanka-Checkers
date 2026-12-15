import { memo } from 'react';
import { Text, Pressable, StyleSheet, View } from 'react-native';

import { colorOf, isKing, type PieceCode, type Square } from '@core/index';
import { board as boardTokens, colors, wood, border, elevation } from '@theme/index';

import { pieceDiameterForCell } from '../pieceLayout';
import { Piece } from './Piece';
import { WoodGrain } from './Texture';

/**
 * Visual state a square may carry. The engine or a future controller decides
 * which one applies; the board never derives these from the rules.
 */
export type SquareHighlight =
  | 'none'
  | 'selected'
  | 'selectable'
  | 'legal-destination'
  | 'capture-destination'
  | 'compulsory-capture'
  | 'capture-chain'
  | 'pending-removal'
  | 'previous-origin'
  | 'previous-destination'
  | 'last-move';

export interface BoardSquareProps {
  /** Engine index, passed back to `onPress`. Optional for isolated rendering. */
  moving?: boolean;
  marker?: string | undefined;
  readonly square?: Square | undefined;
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
  /** Reports the engine index of a tapped playable square. */
  readonly onPress?: ((square: Square) => void) | undefined;
  /** Board-level inactive flag; suppresses the callback. */
  readonly disabled?: boolean;
  /** Board-level display-only flag; suppresses the callback. */
  readonly readOnly?: boolean;
}

const HIGHLIGHT_LABEL: Record<SquareHighlight, string> = {
  none: '',
  selected: ', selected',
  selectable: ', selectable',
  'legal-destination': ', legal destination',
  'capture-destination': ', capture destination',
  'compulsory-capture': ', compulsory capture',
  'capture-chain': ', active capture chain',
  'pending-removal': ', awaiting removal',
  'previous-origin': ', previous move origin',
  'previous-destination': ', previous move destination',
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
 * Purely presentational: it paints a maple or teak cell with a procedural grain
 * and a bevelled edge and, if a piece code is supplied, a `Piece`. A playable
 * square reports its engine index when tapped, but the square itself never
 * selects, moves, promotes or changes the board.
 *
 * A non-interactive square renders as a plain `View`, not a disabled
 * `Pressable`: it has no tap action at all, and 144 static cells stay cheap.
 */
export const BoardSquare = memo(function BoardSquare({
  square,
  marker,
  moving,
  playable,
  piece,
  cellSize,
  name,
  highlight = 'none',
  onPress,
  disabled = false,
  readOnly = false,
}: BoardSquareProps) {
  const owner = colorOf(piece);
  const interactive =
    playable && onPress !== undefined && square !== undefined && !disabled && !readOnly;
  const mode = disabled ? ', disabled' : readOnly ? ', read only' : '';
  const isPreviousMove =
    highlight === 'last-move' ||
    highlight === 'previous-origin' ||
    highlight === 'previous-destination';

  const cellStyle = [
    styles.cell,
    {
      width: cellSize,
      height: cellSize,
      backgroundColor: playable ? boardTokens.dark : boardTokens.light,
    },
  ];
  const accessibility = {
    accessibilityRole: interactive ? ('button' as const) : ('image' as const),
    accessibilityLabel: `${name}, ${playable ? 'dark' : 'light'} square, ${describe(piece)}${HIGHLIGHT_LABEL[highlight]}${marker === 'C' ? ', computer move' : marker === 'start' ? ', hint origin' : marker ? ', hint step ' + marker : ''}${mode}`,
    accessibilityState: playable ? { disabled: disabled || readOnly } : undefined,
  };

  const content = (
    <>
      <WoodGrain tone={playable ? 'teak' : 'maple'} lines={2} />
      {/* Bevelled edge: light from the upper left, shadow at the lower right. */}
      <View pointerEvents="none" style={styles.bevel} />
      {isPreviousMove ? (
        <View
          style={[styles.fill, { backgroundColor: boardTokens.lastMove }]}
          pointerEvents="none"
        />
      ) : null}
      {highlight === 'previous-destination' ? (
        <View style={[styles.fill, styles.previousDestination]} pointerEvents="none" />
      ) : null}
      {highlight === 'selected' ? (
        <View style={[styles.fill, styles.selected]} pointerEvents="none" />
      ) : null}
      {highlight === 'selectable' ? (
        <View style={styles.selectableRing} pointerEvents="none" />
      ) : null}
      {highlight === 'capture-chain' ? (
        <View style={[styles.fill, styles.chain]} pointerEvents="none" />
      ) : null}
      {highlight === 'legal-destination' ? (
        <View
          style={[
            styles.dot,
            {
              width: cellSize * 0.36,
              height: cellSize * 0.36,
              backgroundColor: boardTokens.destinationDot,
            },
          ]}
          pointerEvents="none"
        />
      ) : null}
      {highlight === 'capture-destination' || highlight === 'compulsory-capture' ? (
        <View
          style={[
            styles.captureRing,
            highlight === 'compulsory-capture' ? styles.compulsoryRing : null,
          ]}
          pointerEvents="none"
        />
      ) : null}
      {owner !== null && !moving ? (
        <Piece
          color={owner}
          king={isKing(piece)}
          size={pieceDiameterForCell(cellSize)}
          faded={highlight === 'pending-removal'}
        />
      ) : null}
      {highlight === 'previous-origin' && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: cellSize * 0.45,
            height: cellSize * 0.45,
            borderColor: colors.textMuted,
            borderWidth: 1,
            borderRadius: 20,
          }}
        />
      )}
      {marker && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            borderWidth: marker === 'C' ? 1 : 2,
            borderColor: colors.accent,
            alignItems: marker === 'start' || marker === 'C' ? 'flex-end' : 'center',
            justifyContent: marker === 'start' || marker === 'C' ? 'flex-start' : 'center',
          }}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: colors.textMuted,
              backgroundColor: wood.walnutDeep,
              fontSize: marker === 'C' ? 9 : 11,
              fontWeight: '800',
              paddingHorizontal: 2,
            }}
          >
            {marker === 'start' ? '★' : marker}
          </Text>
        </View>
      )}
    </>
  );

  if (!interactive) {
    return (
      <View testID={`square-${name}`} accessible {...accessibility} style={cellStyle}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={`square-${name}`}
      accessible
      {...accessibility}
      onPress={() => onPress(square)}
      style={({ pressed }) => [cellStyle, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: boardTokens.line,
    overflow: 'hidden',
  },
  bevel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderTopColor: boardTokens.bevelLight,
    borderLeftColor: boardTokens.bevelLight,
    borderBottomColor: boardTokens.bevelDark,
    borderRightColor: boardTokens.bevelDark,
  },
  pressed: {
    opacity: 0.82,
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
    borderColor: boardTokens.selection,
    borderRadius: 999,
    backgroundColor: boardTokens.highlight,
  },
  previousDestination: {
    borderWidth: border.hairline,
    borderColor: boardTokens.frameEdge,
  },
  selectableRing: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderWidth: border.hairline,
    borderColor: boardTokens.destinationDot,
    borderRadius: 4,
  },
  chain: {
    borderWidth: border.thin,
    borderColor: boardTokens.selection,
    borderStyle: 'dashed',
    backgroundColor: boardTokens.lastMove,
  },
  dot: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: boardTokens.frameEdge,
    ...elevation.piece,
  },
  captureRing: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: border.thin,
    borderColor: boardTokens.capture,
    borderRadius: 999,
  },
  compulsoryRing: {
    borderColor: boardTokens.capture,
    borderRadius: 3,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: border.thin,
  },
});
