import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RULE_SET_VERSION } from '@core/rules';
import { colors, radius, spacing, typography } from '@theme/index';

export const RULES_STATUS_LABEL = `Rules approved - v${RULE_SET_VERSION}`;

/**
 * Placeholder home screen for M1.
 * Intentionally contains no game logic, board rendering or navigation.
 */
export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.kicker}>SRI LANKA</Text>
          <Text style={styles.title} accessibilityRole="header">
            Checkers
          </Text>
          <Text style={styles.subtitle}>12 x 12 - offline two-player</Text>
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>{RULES_STATUS_LABEL}</Text>
        </View>

        <View style={styles.actions}>
          <View
            style={styles.button}
            accessible
            accessibilityRole="button"
            accessibilityLabel="New Game"
            accessibilityState={{ disabled: true }}
          >
            <Text style={styles.buttonText}>New Game</Text>
          </View>
          <Text style={styles.hint}>
            Board and gameplay arrive in the next milestone.
          </Text>
        </View>

        <Text style={styles.footer}>v0.1.0 - technical scaffold</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    justifyContent: 'space-between',
  },
  header: {
    gap: spacing.xs,
  },
  kicker: {
    color: colors.accent,
    fontSize: typography.caption,
    letterSpacing: 4,
    fontWeight: '600',
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.subtitle,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentMuted,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  badgeText: {
    color: colors.text,
    fontSize: typography.caption,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  actions: {
    gap: spacing.md,
  },
  button: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontWeight: '600',
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption,
    textAlign: 'center',
  },
  footer: {
    color: colors.textMuted,
    fontSize: typography.caption,
    textAlign: 'center',
  },
});
