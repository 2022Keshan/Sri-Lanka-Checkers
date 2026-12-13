import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, layout, radius, spacing, typography } from '@theme/index';

export interface GameHeaderProps {
  /** Returns to the previous screen. Omitted on the placeholder prototype route. */
  readonly onBack?: (() => void) | undefined;
  /** Opens the rules reference once M4.5 ships it. */
  readonly onOpenRules?: (() => void) | undefined;
  /** Shows the prototype marker so unfinished screens are never mistaken for final. */
  readonly showPrototypeTag?: boolean;
}

/**
 * Gameplay header: back control, wordmark and a rules entry point.
 * Purely presentational; navigation callbacks come from the route.
 */
export function GameHeader({ onBack, onOpenRules, showPrototypeTag = false }: GameHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <Pressable
          accessibilityRole="button"
          testID="header-back"
          accessibilityLabel="Back"
          accessibilityState={{ disabled: onBack === undefined }}
          disabled={onBack === undefined}
          onPress={onBack}
          style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
        >
          <Text style={[styles.iconText, onBack === undefined ? styles.iconTextDisabled : null]}>
            Back
          </Text>
        </Pressable>
      </View>

      <View style={styles.brand}>
        <Text style={styles.kicker}>SRI LANKA</Text>
        <Text style={styles.wordmark} accessibilityRole="header" numberOfLines={1}>
          Checkers
        </Text>
        {showPrototypeTag ? <Text style={styles.prototypeTag}>Visual prototype · M4.1</Text> : null}
      </View>

      <View style={[styles.side, styles.sideRight]}>
        <Pressable
          accessibilityRole="button"
          testID="header-rules"
          accessibilityLabel="Rules"
          accessibilityState={{ disabled: onOpenRules === undefined }}
          disabled={onOpenRules === undefined}
          onPress={onOpenRules}
          style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}
        >
          <Text
            style={[styles.iconText, onOpenRules === undefined ? styles.iconTextDisabled : null]}
          >
            Rules
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTouchTarget,
    gap: spacing.sm,
  },
  side: {
    width: 64,
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  brand: {
    flex: 1,
    alignItems: 'center',
  },
  kicker: {
    color: colors.accent,
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 3,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.display,
    lineHeight: typography.display + 4,
    letterSpacing: 0.4,
  },
  prototypeTag: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  iconButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  pressed: {
    backgroundColor: colors.surfaceRaised,
  },
  iconText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: '600',
  },
  iconTextDisabled: {
    color: colors.textMuted,
  },
});
