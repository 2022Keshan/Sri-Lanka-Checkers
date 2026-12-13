import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Color } from '@core/index';
import { piece as pieceTokens } from '@theme/index';

export interface PieceProps {
  /** Which side the piece belongs to. */
  readonly color: Color;
  /** A king shows a double ring and a bronze crown; a man stays plain. */
  readonly king: boolean;
  /** Diameter in logical pixels, derived from the board cell by the parent. */
  readonly size: number;
  /** Dims the piece for non-active or completed-game presentation. */
  readonly faded?: boolean;
}

const CROWN_MIN_SIZE = 26;

/**
 * A single board piece drawn with layered native Views only.
 *
 * No image assets or rendering libraries are used, so the piece scales cleanly
 * to any cell size and stays cheap on low-end phones. Ivory and ebony differ in
 * both luminance and rim, so the sides are distinguishable without colour alone.
 */
export const Piece = memo(function Piece({ color, king, size, faded = false }: PieceProps) {
  const isIvory = color === 'ivory';
  const diameter = Math.max(size, 8);
  const rimWidth = Math.max(1, Math.round(diameter * 0.06));
  const innerSize = Math.round(diameter * 0.66);
  const coreSize = Math.round(diameter * 0.4);
  const showCrown = king && diameter >= CROWN_MIN_SIZE;
  const crownWidth = Math.round(diameter * 0.34);
  const crownBarHeight = Math.max(2, Math.round(diameter * 0.06));
  const crownStud = Math.max(2, Math.round(diameter * 0.08));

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
          backgroundColor: isIvory ? pieceTokens.ivoryBody : pieceTokens.ebonyBody,
          borderColor: isIvory ? pieceTokens.ivoryRim : pieceTokens.ebonyRim,
          opacity: faded ? 0.55 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.innerRing,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            borderWidth: Math.max(1, Math.round(diameter * 0.03)),
            borderColor: isIvory ? pieceTokens.ivoryShadow : pieceTokens.ebonyHighlight,
          },
        ]}
      >
        {texture(king, diameter, coreSize, isIvory)}
        {king ? (
          <View
            testID="piece-king-crown"
            style={[
              styles.crown,
              {
                width: crownWidth,
                height: crownBarHeight,
                backgroundColor: pieceTokens.crown,
              },
            ]}
          >
            {showCrown ? (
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
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
});

/** Small centre dot keeps a king readable when it is too small for a crown. */
function texture(king: boolean, diameter: number, coreSize: number, isIvory: boolean) {
  if (king) {
    return null;
  }

  return (
    <View
      style={{
        width: coreSize,
        height: coreSize,
        borderRadius: coreSize / 2,
        backgroundColor: isIvory ? pieceTokens.ivoryHighlight : pieceTokens.ebonyHighlight,
        opacity: 0.7,
        marginTop: -Math.round(diameter * 0.02),
      }}
    />
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  crown: {
    borderRadius: 2,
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
});
