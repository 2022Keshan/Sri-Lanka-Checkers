import { withClick } from '../../audio/sounds';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  border,
  colors,
  control,
  elevation,
  fonts,
  layout,
  radius,
  spacing,
  typography,
  wood,
} from '@theme/index';

import type { GameResult } from '../gameViewModel';

export interface GameResultBannerProps {
  celebrate?: boolean;
  readonly result: GameResult;
  readonly onPlayAgain: () => void;
  readonly onMenu: () => void;
}

/**
 * End-of-match summary. The result, winner and reason come from the engine
 * status through the view model; this component only presents them and offers
 * the two approved next actions.
 */
export function GameResultBanner({
  celebrate,
  result,
  onPlayAgain,
  onMenu,
}: GameResultBannerProps) {
  const [shine] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!celebrate) return;
    shine.setValue(0);
    const effect = Animated.timing(shine, { toValue: 1, duration: 680, useNativeDriver: true });
    effect.start();
    return () => effect.stop();
  }, [celebrate, shine]);
  const isDraw = result.winner === null;

  return (
    <View
      testID="game-result"

      style={[styles.banner, isDraw ? styles.drawBanner : styles.winBanner]}
    >
      <View pointerEvents="none" style={styles.sheen} />
      {celebrate && (
        <Animated.View
          testID="win-shine"
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: colors.accent,
              opacity: shine.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.32, 0] }),
            },
          ]}
        />
      )}
      <Text
        accessibilityRole="alert"
        accessibilityLabel={result.title + '. ' + result.detail}
        style={styles.title}
        numberOfLines={1}
        maxFontSizeMultiplier={layout.maxFontScale}
      >
        {result.title}
      </Text>
      <Text style={styles.detail} maxFontSizeMultiplier={layout.maxFontScale}>
        {result.detail}
      </Text>
      <View style={styles.actions}>
        <Pressable
          testID="result-play-again"
          accessibilityRole="button"
          accessibilityLabel="Play Again"
          onPress={withClick(onPlayAgain)}
          style={({ pressed }) => [
            styles.button,
            styles.primaryButton,
            pressed ? styles.pressed : null,
          ]}
        >
          <Text
            style={styles.primaryText}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            Play Again
          </Text>
        </Pressable>
        <Pressable
          testID="result-menu"
          accessibilityRole="button"
          accessibilityLabel="Main Menu"
          onPress={withClick(onMenu)}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            pressed ? styles.pressed : null,
          ]}
        >
          <Text
            style={styles.secondaryText}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            Main Menu
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radius.md,
    borderWidth: border.thin,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
    overflow: 'hidden',
    ...elevation.panel,
  },
  winBanner: {
    backgroundColor: wood.walnut,
    borderColor: colors.accent,
  },
  drawBanner: {
    backgroundColor: wood.walnut,
    borderColor: wood.inlay,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlay,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.heading,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  detail: {
    color: colors.textMuted,
    fontSize: typography.caption,
    lineHeight: 17,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  button: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: border.hairline,
    paddingHorizontal: spacing.sm,
  },
  primaryButton: {
    backgroundColor: control.face,
    borderColor: colors.accent,
  },
  secondaryButton: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
  },
  pressed: {
    backgroundColor: control.faceLight,
  },
  primaryText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: '700',
  },
  secondaryText: {
    color: colors.textMuted,
    fontSize: typography.label,
    fontWeight: '600',
  },
});
