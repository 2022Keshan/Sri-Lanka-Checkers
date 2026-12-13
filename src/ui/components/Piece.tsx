import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Color } from '@core/index';
import { elevation, piece as pieceTokens } from '@theme/index';

export interface PieceProps {
  /** Which side the piece belongs to. */
  readonly color: Color;
  /** A king shows an engraved gold crown and a double ring; a man stays plain. */
  readonly king: boolean;
  /** Diameter in logical pixels, derived from the board cell by the parent. */
  readonly size: number;
  /** Dims the piece for non-active or completed-game presentation. */
  readonly faded?: boolean;
}

const CROWN_MAX_TOP = 3;

/**
 * A single carved board piece drawn with layered native Views only.
 *
 * M4.1-R2 gives both sides the look of turned wood: a darker rim, two engraved
 * concentric rings, a highlight along the upper edge and a slightly raised
 * centre. Kings add a gold crown and an inner gold ring, so they read by shape
 * and ornament as well as by colour.
 *
 * No image assets or rendering libraries are used, so the piece scales cleanly
 * to any cell size and stays cheap on low-end phones.
 */
export const Piece = memo(function Piece({ color, king, size, faded = false }: PieceProps) {
  const isIvory = color === 'ivory';
  const diameter = Math.max(size, 8);
  const rimWidth = Math.max(1, Math.round(diameter * 0.07));
  const ringOuter = Math.round(diameter * 0.72);
  const ringInner = Math.round(diameter * 0.5);
  const coreSize = Math.round(diameter * 0.3);
  const showRings = diameter >= 14;
  const crownWidth = Math.round(diameter * 0.38);
  const crownBarHeight = Math.max(2, Math.round(diameter * 0.07));
  const crownStud = Math.max(2, Math.round(diameter * 0.09));
  const crownOffset = Math.max(1, Math.min(CROWN_MAX_TOP, Math.round(diameter * 0.05)));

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
            width: diameter * 0.82,
            height: diameter * 0.82,
            borderRadius: diameter / 2,
            borderWidth: Math.max(1, Math.round(diameter * 0.03)),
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
                borderWidth: Math.max(1, Math.round(diameter * 0.025)),
                borderColor: ringColor,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.ring,
              {
                width: ringInner,
                height: ringInner,
                borderRadius: ringInner / 2,
                borderWidth: Math.max(1, Math.round(diameter * 0.02)),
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
          backgroundColor: king ? pieceTokens.crownShade : highlight,
          opacity: king ? 0.35 : isIvory ? 0.55 : 0.4,
        }}
      />
      {king ? (
        <View
          testID="piece-king-crown"
          style={[
            styles.crown,
            {
              width: crownWidth,
              height: crownBarHeight,
              backgroundColor: pieceTokens.crown,
              marginTop: -crownOffset,
            },
          ]}
        >
          <View style={[styles.crownPoints, { width: crownWidth, height: crownStud }]}>
            <View
              style={[
                styles.crownStud,
                { width: crownStud, height: crownStud, backgroundColor: pieceTokens.crown },
              ]}
            />
            <View
              style={[
                styles.crownStud,
                {
                  width: crownStud,
                  height: crownStud + crownBarHeight,
                  backgroundColor: pieceTokens.crown,
                },
              ]}
            />
            <View
              style={[
                styles.crownStud,
                { width: crownStud, height: crownStud, backgroundColor: pieceTokens.crown },
              ]}
            />
          </View>
          <View
            pointerEvents="none"
            style={[styles.crownShade, { backgroundColor: pieceTokens.crownShade }]}
          />
        </View>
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
