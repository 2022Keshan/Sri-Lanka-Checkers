import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { elevation, wood } from '@theme/index';

import { Piece } from './Piece';
import { WoodGrain } from './Texture';

export interface EmblemProps {
  /** Diameter of the medallion in logical pixels. */
  readonly size?: number;
}

/**
 * Original brand emblem: two overlapping checkers pieces on a gold-rimmed
 * walnut medallion. Drawn from the same primitives as the board, so it stays
 * crisp at any size and carries no third-party artwork or national symbols.
 */
export const Emblem = memo(function Emblem({ size = 96 }: EmblemProps) {
  const rim = Math.max(2, Math.round(size * 0.035));
  const pieceSize = Math.round(size * 0.46);
  const offset = Math.round(size * 0.13);

  return (
    <View
      testID="brand-emblem"
      accessible={false}
      style={[
        styles.medallion,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: rim,
          borderColor: wood.inlay,
        },
        elevation.panel,
      ]}
    >
      <WoodGrain tone="walnut" lines={3} />
      <View
        style={[
          styles.ebonyPiece,
          {
            width: pieceSize,
            height: pieceSize,
            borderRadius: pieceSize / 2,
            left: size / 2 - pieceSize + offset * 0.4,
            top: size / 2 - pieceSize + offset,
          },
        ]}
      >
        <Piece color="ebony" king={false} size={pieceSize} />
      </View>
      <View
        style={[
          styles.ivoryPiece,
          {
            width: pieceSize,
            height: pieceSize,
            borderRadius: pieceSize / 2,
            left: size / 2 - offset * 1.4,
            top: size / 2 - offset * 1.2,
          },
        ]}
      >
        <Piece color="ivory" king size={pieceSize} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  medallion: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: wood.walnut,
    overflow: 'hidden',
  },
  ebonyPiece: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ivoryPiece: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
