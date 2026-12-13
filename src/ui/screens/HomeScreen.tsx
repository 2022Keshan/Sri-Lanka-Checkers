import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RULE_SET_VERSION } from '@core/rules';
import { colors, fonts, layout, radius, spacing, typography } from '@theme/index';

export const RULES_STATUS_LABEL = `Rules approved - v${RULE_SET_VERSION}`;

export interface HomeScreenProps {
  /** Opens the M4.1 board prototype. Absent only in isolated component tests. */
  readonly onOpenPrototype?: (() => void) | undefined;
}

/**
 * Title screen. Navigation is injected by the route; no game logic lives here.
 *
 * Content is top-aligned inside a scroll view instead of being spread to the
 * screen edges, which removes the large empty band that appeared on tall phones.
 */
export default function HomeScreen({ onOpenPrototype }: HomeScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.hero}>
          <Text style={styles.kicker} numberOfLines={1} maxFontSizeMultiplier={layout.maxFontScale}>
            SRI LANKA
          </Text>
          <Text
            style={styles.title}
            accessibilityRole="header"
            accessibilityLabel="Sri Lanka Checkers"
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            Checkers
          </Text>
          <View style={styles.rule} />
          <Text style={styles.subtitle} maxFontSizeMultiplier={layout.maxFontScale}>
            Traditional 12 × 12 · two players · offline
          </Text>
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1} maxFontSizeMultiplier={layout.maxFontScale}>
            {RULES_STATUS_LABEL}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open board prototype"
            accessibilityState={{ disabled: onOpenPrototype === undefined }}
            disabled={onOpenPrototype === undefined}
            onPress={onOpenPrototype}
            style={({ pressed }) => [
              styles.button,
              styles.buttonPrimary,
              pressed ? styles.pressed : null,
            ]}
          >
            <Text
              style={styles.buttonPrimaryText}
              numberOfLines={1}
              maxFontSizeMultiplier={layout.maxFontScale}
            >
              Open board prototype
            </Text>
          </Pressable>

          <View
            style={styles.button}
            accessible
            accessibilityRole="button"
            accessibilityLabel="New Game"
            accessibilityState={{ disabled: true }}
          >
            <Text
              style={styles.buttonText}
              numberOfLines={1}
              maxFontSizeMultiplier={layout.maxFontScale}
            >
              New Game
            </Text>
          </View>
          <Text style={styles.hint} maxFontSizeMultiplier={layout.maxFontScale}>
            Board preview is live. Full gameplay and controls arrive in the next M4 steps.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText} numberOfLines={1} maxFontSizeMultiplier={layout.maxFontScale}>
            v0.1.0 · M4.1 visual prototype
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  hero: {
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
    fontFamily: fonts.display,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: 0.3,
  },
  rule: {
    width: 56,
    height: 2,
    backgroundColor: colors.accent,
    opacity: 0.7,
    marginVertical: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.subtitle,
    lineHeight: 21,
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
    letterSpacing: 0.4,
  },
  actions: {
    gap: spacing.sm,
  },
  button: {
    minHeight: layout.minTouchTarget + 8,
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  buttonPrimary: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
  },
  buttonPrimaryText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  buttonText: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption,
    lineHeight: 17,
    paddingHorizontal: spacing.xs,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.4,
  },
});
