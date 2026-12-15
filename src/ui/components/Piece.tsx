import { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { Color } from '@core/index';
import { elevation, piece as pieceTokens } from '@theme/index';

import { computePieceMetrics } from '../pieceLayout';

export interface PieceProps {
  /** Which side the piece belongs to. */
  readonly color: Color;
  /** A king shows an engraved gold crown and a double ring; a man stays plain. */
  readonly king: boolean;
  /** Diameter in logical pixels, derived from the board cell by the parent. */
  readonly size: number;
  /**
   * Externally supplied visual state: a piece awaiting removal is dimmed but
   * still painted. Selection, legal moves and captures are square states, not
   * piece states.
   */
  readonly crownOpacity?: Animated.AnimatedInterpolation<number> | undefined;
  readonly faded?: boolean;
}

/**
 * A single carved board piece drawn with layered native Views only.
 *
 * M4.1-R2 gives both sides the look of turned wood: a darker rim, two engraved
 * concentric rings, a highlight along the upper edge and a slightly raised
 * centre. Kings add a gold crown and an inner gold ring, so they read by shape
 * and ornament as well as by colour.
 *
 * All sub-element sizes come from `computePieceMetrics`, which guarantees whole
 * pixels, a centred body and a crown that fits at every cell size. No image
 * assets or rendering libraries are used, so the piece stays cheap on low-end
 * phones.
 */
export const Piece = memo(function Piece({
  color,
  king,
  size,
  crownOpacity,
  faded = false,
}: PieceProps) {
  const crownInk = color === 'ivory' ? pieceTokens.ebonyBody : pieceTokens.crown;
  const isIvory = color === 'ivory';
  const metrics = computePieceMetrics(size);
  const {
    diameter,
    rimWidth,
    ringOuter,
    ringInner,
    coreSize,
    showRings,
    crownWidth,
    crownBarHeight,
    crownStud,
    crownPointWidth,
    crownOffset,
    edgeLightSize,
    edgeLightBorder,
    ringOuterBorder,
    ringInnerBorder,
  } = metrics;

  const body = isIvory ? pieceTokens.ivoryBody : pieceTokens.ebonyBody;
  const rim = isIvory ? pieceTokens.ivoryRim : pieceTokens.ebonyRim;
  const ringColor = isIvory ? pieceTokens.ivoryRing : pieceTokens.ebonyRing;
  const highlight = isIvory ? pieceTokens.ivoryHighlight : pieceTokens.ebonyHighlight;

  return (
    <View
      testID={`piece-${color}-${king ? 'king' : 'man'}`}
      accessible={false}
      style={[
        styles.body,
        {
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          borderWidth: rimWidth,
          backgroundColor: body,
          borderColor: rim,
          opacity: faded ? 0.55 : 1,
        },
        elevation.piece,
      ]}
    >
      {/* Soft upper-edge highlight, like light catching a polished rim. */}
      <View
        pointerEvents="none"
        style={[
          styles.edgeLight,
          {
            width: edgeLightSize,
            height: edgeLightSize,
            borderRadius: diameter / 2,
            borderWidth: edgeLightBorder,
            borderTopColor: highlight,
            borderLeftColor: highlight,
            opacity: isIvory ? 0.85 : 0.55,
          },
        ]}
      />
      {showRings ? (
        <>
          <View
            testID="piece-engraved-ring"
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: ringOuter,
                height: ringOuter,
                borderRadius: ringOuter / 2,
                borderWidth: ringOuterBorder,
                borderColor: ringColor,
              },
            ]}
          />
          <View
            testID="piece-engraved-ring-inner"
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: ringInner,
                height: ringInner,
                borderRadius: ringInner / 2,
                borderWidth: ringInnerBorder,
                borderColor: highlight,
                opacity: isIvory ? 0.7 : 0.55,
              },
            ]}
          />
        </>
      ) : null}
      <View
        pointerEvents="none"
        style={{
          width: coreSize,
          height: coreSize,
          borderRadius: coreSize / 2,
          backgroundColor: king && color === 'ebony' ? pieceTokens.crownShade : highlight,
          opacity: king ? 0.35 : isIvory ? 0.55 : 0.4,
        }}
      />
      {king ? (
        <Animated.View
          testID="piece-king-crown"
          style={[
            styles.crown,
            { opacity: crownOpacity ?? 1 },
            {
              width: crownWidth,
              height: crownBarHeight,
              backgroundColor: crownInk,
              marginTop: -crownOffset,
            },
          ]}
        >
          <View
            testID="piece-king-crown-points"
            style={[styles.crownPoints, { width: crownWidth, height: crownStud }]}
          >
            <View
              testID="piece-crown-point"
              style={[
                styles.crownStud,
                {
                  width: crownPointWidth,
                  height: crownStud,
                  backgroundColor: crownInk,
                },
              ]}
            />
            <View
              testID="piece-crown-point"
              style={[
                styles.crownStud,
                {
                  width: crownPointWidth,
                  height: crownStud + crownBarHeight,
                  backgroundColor: crownInk,
                },
              ]}
            />
            <View
              testID="piece-crown-point"
              style={[
                styles.crownStud,
                {
                  width: crownPointWidth,
                  height: crownStud,
                  backgroundColor: crownInk,
                },
              ]}
            />
          </View>
          <View
            pointerEvents="none"
            style={[styles.crownShade, { backgroundColor: pieceTokens.crownShade }]}
          />
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  edgeLight: {
    position: 'absolute',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  ring: {
    position: 'absolute',
  },
  crown: {
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  crownPoints: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  crownStud: {
    borderTopLeftRadius: 1,
    borderTopRightRadius: 1,
  },
  crownShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    opacity: 0.7,
  },
});
