import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, layout, radius, spacing, typography } from '@theme/index';

export interface GameHeaderProps {
  /** Returns to the previous screen. Omitted when no route supplies it. */
  readonly onBack?: (() => void) | undefined;
  /** Opens the rules reference once a later milestone ships it. */
  readonly onOpenRules?: (() => void) | undefined;
}

/**
 * Compact gameplay header: one back control, centred wordmark, one rules control.
 *
 * The previous header reserved 64 dp per side and stacked a third line, which
 * left the brand column too narrow at large font scales: "SRI LANKA" wrapped and
 * its second line was clipped to "SRI". The side slots are now 44 dp touch
 * targets, the brand is a single two-line block with no-wrap labels, and the
 * prototype marker moved to the footer so the header keeps one compact row.
 */
export function GameHeader({ onBack, onOpenRules }: GameHeaderProps) {
  const backDisabled = onBack === undefined;
  const rulesDisabled = onOpenRules === undefined;

  return (
    <View style={styles.header}>
      <Pressable
        testID="header-back"
        accessibilityRole="button"
        accessibilityLabel="Back"
        accessibilityState={{ disabled: backDisabled }}
        disabled={backDisabled}
        onPress={onBack}
        hitSlop={spacing.xs}
        style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
      >
        <View
          style={[
            styles.chevron,
            { borderColor: backDisabled ? colors.textMuted : colors.text },
          ]}
        />
      </Pressable>

      <View style={styles.brand}>
        <Text
          style={styles.kicker}
          numberOfLines={1}
          maxFontSizeMultiplier={layout.maxFontScale}
        >
          SRI LANKA
        </Text>
        <Text
          style={styles.wordmark}
          accessibilityRole="header"
          accessibilityLabel="Sri Lanka Checkers"
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          Checkers
        </Text>
      </View>

      <Pressable
        testID="header-rules"
        accessibilityRole="button"
        accessibilityLabel="Rules"
        accessibilityState={{ disabled: rulesDisabled }}
        disabled={rulesDisabled}
        onPress={onOpenRules}
        hitSlop={spacing.xs}
        style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
      >
        <Text
          style={[styles.rulesMark, { color: rulesDisabled ? colors.textMuted : colors.text }]}
          maxFontSizeMultiplier={1.2}
        >
          ?
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    gap: spacing.sm,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    flexShrink: 0,
  },
  pressed: {
    backgroundColor: colors.surfaceRaised,
  },
  chevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
    marginLeft: 4,
  },
  rulesMark: {
    fontSize: typography.heading,
    fontWeight: '700',
  },
  brand: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    color: colors.accent,
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 2.4,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: 0.3,
  },
});
