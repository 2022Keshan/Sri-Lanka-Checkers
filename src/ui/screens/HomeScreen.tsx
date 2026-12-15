import config from '../../../app.json';
import { Action } from './Preferences';
import { withClick } from '../../audio/sounds';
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

export const RULES_STATUS_LABEL = `Family rules v${RULE_SET_VERSION}`;

export interface HomeScreenProps {
  /** Starts a fresh two-player match. Absent only in isolated component tests. */
  readonly onContinue?: (() => void) | undefined;
  readonly onHistory?: () => void;
  readonly onStatistics?: () => void;
  readonly onSettings?: () => void;
  readonly error?: string;
  readonly onOpenRules?: () => void;
  readonly onNewGame?: (() => void) | undefined;
}

/**
 * Title screen. Navigation is injected by the route; no game logic lives here.
 *
 * The brand and actions are centred on tall screens and scroll on short ones.
 */
export default function HomeScreen({
  onNewGame,
  onOpenRules,
  onHistory,
  onStatistics,
  onSettings,
  onContinue,
  error,
}: HomeScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <FeltBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.hero}>
          <Emblem size={88} />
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
            Traditional 12 × 12 · offline
          </Text>
        </View>

        <View style={styles.badge}>
          <Text
            style={styles.badgeText}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            {RULES_STATUS_LABEL}
          </Text>
        </View>

        <View style={styles.actions}>
          {error ? (
            <Text style={styles.hint} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          {onContinue && <Action label="Continue Game" primary run={onContinue} />}

          <Pressable
            testID="new-game"
            accessibilityRole="button"
            accessibilityLabel="New Game"
            accessibilityState={{ disabled: onNewGame === undefined }}
            disabled={onNewGame === undefined}
            onPress={withClick(onNewGame)}
            style={({ pressed }) => [
              styles.button,
              onNewGame === undefined
                ? styles.buttonDisabled
                : onContinue
                  ? { backgroundColor: colors.accent }
                  : styles.buttonPrimary,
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
              New Game
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {onHistory && (
              <View style={{ flex: 1 }}>
                <Action label="History" run={onHistory} />
              </View>
            )}
            {onStatistics && (
              <View style={{ flex: 1 }}>
                <Action label="Statistics" run={onStatistics} />
              </View>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="How to Play"
            disabled={!onOpenRules}
            onPress={withClick(onOpenRules)}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: pressed ? colors.accent : control.amber,
                borderColor: colors.accent,
              },
            ]}
          >
            <Text style={styles.buttonPrimaryText}>How to Play</Text>
          </Pressable>
          {onSettings && <Action label="Settings" run={onSettings} />}
          <Text style={styles.hint} maxFontSizeMultiplier={layout.maxFontScale}>
            Play offline with a friend or the computer. Ivory moves first. Completed turns save
            automatically.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text
            style={styles.footerText}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            Version {config.expo.version}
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
    justifyContent: 'center',
    maxWidth: 510,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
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
    backgroundColor: control.primary,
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
    color: control.edge,
    fontSize: typography.body,
    fontWeight: '700',
    letterSpacing: 0.3,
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
    marginTop: 0,
    paddingTop: spacing.lg,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
});
