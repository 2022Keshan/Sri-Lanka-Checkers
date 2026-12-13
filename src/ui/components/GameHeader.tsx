import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  border,
  colors,
  control,
  fonts,
  layout,
  radius,
  spacing,
  typography,
  wood,
} from '@theme/index';

export interface GameHeaderProps {
  /** Returns to the previous screen. Omitted when no route supplies it. */
  readonly onBack?: (() => void) | undefined;
  /** Opens the rules reference once a later milestone ships it. */
  readonly onOpenRules?: (() => void) | undefined;
}

/**
 * Compact gameplay header: one back control, centred wordmark, one rules control.
 *
 * M4.1-R2 sets the header in walnut and gold and keeps the R1 layout rules: the
 * side slots are 44 dp touch targets, the brand is a single two-line block with
 * no-wrap labels, and the prototype marker lives in the footer so the header
 * stays one row tall. The complete label must survive a 1.4x font scale.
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
            { borderColor: backDisabled ? colors.textMuted : colors.accent },
          ]}
        />
      </Pressable>

      <View style={styles.brand}>
        <View style={styles.brandLine}>
          <Text
            style={styles.kicker}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            SRI LANKA
          </Text>
        </View>
        <Text
          style={styles.wordmark}
          accessibilityRole="header"
          accessibilityLabel="Sri Lanka Checkers"
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          Checkers
        </Text>
        <View style={styles.rule} />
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
          style={[styles.rulesMark, { color: rulesDisabled ? colors.textMuted : colors.accent }]}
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
    paddingBottom: spacing.xs,
    borderBottomWidth: border.hairline,
    borderBottomColor: wood.inlaySoft,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: border.hairline,
    borderColor: wood.walnutLight,
    backgroundColor: wood.walnut,
    flexShrink: 0,
  },
  pressed: {
    backgroundColor: control.faceLight,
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
    fontFamily: fonts.display,
  },
  brand: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLine: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontSize: 25,
    lineHeight: 28,
    letterSpacing: 0.4,
  },
  rule: {
    width: 28,
    height: 1,
    marginTop: 1,
    backgroundColor: colors.accent,
    opacity: 0.65,
  },
});
