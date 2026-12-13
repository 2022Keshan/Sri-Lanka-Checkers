import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RULE_SET_VERSION } from '@core/rules';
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

import { Emblem } from '../components/Emblem';
import { FeltBackdrop, WoodGrain } from '../components/Texture';

export const RULES_STATUS_LABEL = `Rules approved - v${RULE_SET_VERSION}`;

export interface HomeScreenProps {
  /** Opens the M4.1 board prototype. Absent only in isolated component tests. */
  readonly onOpenPrototype?: (() => void) | undefined;
}

/**
 * Title screen. Navigation is injected by the route; no game logic lives here.
 *
 * M4.1-R2 sets the title over green felt with an original wooden emblem, gold
 * detailing and tactile walnut buttons. Content stays top-aligned inside a
 * scroll view, so tall phones do not open a large empty band.
 */
export default function HomeScreen({ onOpenPrototype }: HomeScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <FeltBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.hero}>
          <Emblem size={84} />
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
            <WoodGrain tone="walnut" lines={3} />
            <View pointerEvents="none" style={styles.sheen} />
            <Text
              style={styles.buttonPrimaryText}
              numberOfLines={1}
              maxFontSizeMultiplier={layout.maxFontScale}
            >
              Open board prototype
            </Text>
          </Pressable>

          <View
            style={[styles.button, styles.buttonDisabled]}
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
            v0.1.0 · R2 wooden theme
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  kicker: {
    color: colors.accent,
    fontSize: typography.caption,
    letterSpacing: 4,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: 0.4,
  },
  rule: {
    width: 64,
    height: 1,
    backgroundColor: colors.accent,
    opacity: 0.8,
    marginVertical: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.subtitle,
    lineHeight: 21,
    textAlign: 'center',
  },
  badge: {
    alignSelf: 'center',
    borderColor: wood.inlaySoft,
    borderWidth: border.hairline,
    backgroundColor: 'rgba(11, 36, 24, 0.55)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  badgeText: {
    color: colors.textMuted,
    fontSize: typography.caption,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  actions: {
    gap: spacing.sm,
  },
  button: {
    minHeight: layout.minTouchTarget + 10,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: border.hairline,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    overflow: 'hidden',
  },
  buttonPrimary: {
    backgroundColor: control.face,
    borderColor: colors.accent,
    ...elevation.panel,
  },
  buttonDisabled: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
    opacity: 0.75,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlay,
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
    backgroundColor: control.faceLight,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption,
    lineHeight: 17,
    paddingHorizontal: spacing.xs,
    textAlign: 'center',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
});
