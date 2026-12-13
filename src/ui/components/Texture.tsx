import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { felt, wood } from '@theme/index';

export type WoodTone = 'maple' | 'teak' | 'walnut';

export interface WoodGrainProps {
  /** Surface family the grain is drawn on. */
  readonly tone: WoodTone;
  /** Number of grain lines; squares use two, larger surfaces use five. */
  readonly lines?: number;
}

interface GrainLine {
  readonly top: string;
  readonly height: number;
  readonly opacity: number;
  readonly inset: string;
  readonly slope: string;
}

/**
 * Deterministic grain lines. Fixed positions keep rendering stable between
 * renders and across the 144 squares, and avoid any randomness in layout.
 */
const GRAIN: readonly GrainLine[] = [
  { top: '16%', height: 1, opacity: 0.9, inset: '3%', slope: '-0.8deg' },
  { top: '38%', height: 1, opacity: 0.55, inset: '9%', slope: '0.5deg' },
  { top: '57%', height: 1, opacity: 0.75, inset: '2%', slope: '-0.4deg' },
  { top: '73%', height: 1, opacity: 0.45, inset: '12%', slope: '0.7deg' },
  { top: '88%', height: 1, opacity: 0.6, inset: '5%', slope: '-0.5deg' },
];

/**
 * Procedural wood grain. Drawn as translucent native Views, so there are no
 * image assets, no network requests and no licensing questions. It is purely
 * decorative: `pointerEvents="none"` keeps taps on the surface beneath.
 */
export const WoodGrain = memo(function WoodGrain({ tone, lines = 5 }: WoodGrainProps) {
  const grainColor = tone === 'maple' ? wood.grainDark : wood.grainLight;
  const visible = GRAIN.slice(0, Math.max(0, Math.min(lines, GRAIN.length)));

  return (
    <View testID={`wood-grain-${tone}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
      {visible.map((line) => (
        <View
          key={line.top}
          style={{
            position: 'absolute',
            top: line.top,
            left: line.inset,
            right: line.inset,
            height: line.height,
            backgroundColor: grainColor,
            opacity: line.opacity,
            transform: [{ rotate: line.slope }],
          }}
        />
      ))}
    </View>
  );
});

export interface FeltBackdropProps {
  readonly style?: StyleProp<ViewStyle>;
}

/**
 * Deep green felt behind every screen. Three broad, low-contrast bands suggest
 * a woven surface under gentle light without turning into a pattern; the board
 * must stay the focal point.
 */
export const FeltBackdrop = memo(function FeltBackdrop({ style }: FeltBackdropProps) {
  return (
    <View testID="felt-backdrop" pointerEvents="none" style={[styles.felt, style]}>
      <View style={[styles.band, styles.bandTop]} />
      <View style={[styles.band, styles.bandBottom]} />
      <View style={[styles.weave, styles.weaveOne]} />
      <View style={[styles.weave, styles.weaveTwo]} />
      <View style={[styles.weave, styles.weaveThree]} />
    </View>
  );
});

const styles = StyleSheet.create({
  felt: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: felt.base,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: '-20%',
    right: '-20%',
    height: '42%',
  },
  bandTop: {
    top: '-8%',
    backgroundColor: felt.light,
    opacity: 0.16,
  },
  bandBottom: {
    bottom: '-10%',
    backgroundColor: felt.deep,
    opacity: 0.5,
  },
  weave: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
  },
  weaveOne: {
    top: '28%',
    backgroundColor: felt.textureLight,
  },
  weaveTwo: {
    top: '54%',
    backgroundColor: felt.textureDark,
  },
  weaveThree: {
    top: '81%',
    backgroundColor: felt.textureLight,
  },
});
