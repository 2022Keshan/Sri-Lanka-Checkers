import { withClick } from '../../audio/sounds';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RULE_SET_VERSION } from '@core/index';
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

import { FeltBackdrop } from '../components/Texture';

export interface RulesScreenProps {
  readonly onBack?: (() => void) | undefined;
}

interface RuleSection {
  readonly key: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
}

/**
 * In-app rules reference. Every statement mirrors `docs/GAME_RULES.md` v1.0.0
 * and never introduces a rule the engine does not implement.
 */
export const RULE_SECTIONS: readonly RuleSection[] = [
  {
    key: 'board',
    title: 'Board and setup',
    paragraphs: [
      'The board is 12 × 12 squares: 144 in total, 72 of them playable. The playable squares are the dark squares.',
      'Each player starts with 30 pieces on the five rows nearest them. The two middle rows stay empty. Ivory sits at the bottom and moves first.',
    ],
  },
  {
    key: 'movement',
    title: 'Ordinary movement',
    paragraphs: [
      'An ordinary piece steps one square diagonally forward, onto an empty playable square. It never steps backwards and never lands on an occupied square.',
    ],
  },
  {
    key: 'captures',
    title: 'Capturing',
    paragraphs: [
      'A piece captures by jumping an adjacent enemy piece diagonally, forwards or backwards, and landing on the empty square immediately beyond.',
      'Capturing is compulsory. If any capture exists, a quiet move is not allowed.',
      'There is no longest-capture rule. You may choose any complete capture sequence.',
      'Once a capture starts it must continue until that piece has no further capture. Captured pieces are removed at the end of the sequence and no piece may be jumped twice in one sequence.',
    ],
  },
  {
    key: 'kings',
    title: 'Kings (Dama)',
    paragraphs: [
      'A king moves any number of empty squares along a diagonal.',
      'A king captures an enemy piece at any distance along a diagonal and may land on any empty square beyond it. It may change direction after every jump, and its whole sequence counts as one turn.',
      'Kings remain subject to compulsory capture and must finish their sequence.',
    ],
  },
  {
    key: 'promotion',
    title: 'Promotion',
    paragraphs: [
      'An ordinary piece promotes to a king only when it ends its turn on the opponent’s last row.',
      'A piece that reaches the last row in the middle of a capture chain does not promote there. It continues as an ordinary piece and promotes only if the chain ends on that row.',
    ],
  },
  {
    key: 'winning',
    title: 'Winning',
    paragraphs: [
      'A player wins when the opponent has no pieces left, or when the opponent has no legal move on their turn (a blockade).',
    ],
  },
  {
    key: 'draws',
    title: 'Draws',
    paragraphs: [
      'The game is drawn when 25 consecutive moves by each side (50 plies) contain no capture and no move by an ordinary piece. King moves do not reset this counter.',
      'The game is drawn immediately when only kings remain on the board.',
      'There is no threefold-repetition draw and no clock.',
    ],
  },
  {
    key: 'undo',
    title: 'Undo and restart',
    paragraphs: [
      'Undo is unlimited in local two-player play and steps back one completed move at a time. It is unavailable in the middle of a capture chain.',
      'Choose Ivory, Ebony or Random against the computer. Ivory always opens. Undo takes back your last turn and the computer reply, if played. Difficulty changes how the computer chooses moves. The same rules apply.',
      'Restart asks for confirmation, then sets up a fresh match with no history from the previous game.',
      'Completed turns save on this device. Resume from Continue Game. An unfinished capture restarts from the last completed turn.',
    ],
  },
  {
    key: 'variant',
    title: 'About this variant',
    paragraphs: [
      'This is a modern family variant of Sri Lankan Dām. It keeps the 12 × 12 board, 30 pieces per side, flying kings and compulsory capture, but men move forward only. It is not a reproduction of H. Parker’s 1909 rules.',
    ],
  },
];

export function RulesScreen({ onBack }: RulesScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <FeltBackdrop />
      <View testID="rules-header" style={styles.header}>
        <Pressable
          testID="rules-back"
          accessibilityRole="button"
          accessibilityLabel="Back to game"
          accessibilityState={{ disabled: onBack === undefined }}
          disabled={onBack === undefined}
          onPress={withClick(onBack)}
          style={({ pressed }) => [
            styles.backButton,
            onBack === undefined ? styles.backDisabled : null,
            pressed ? styles.pressed : null,
          ]}
        >
          <Text style={styles.backText} maxFontSizeMultiplier={layout.maxFontScale}>
            ‹ Back
          </Text>
        </Pressable>
        <Text
          style={styles.headerTitle}
          accessibilityRole="header"
          numberOfLines={1}
          maxFontSizeMultiplier={layout.maxFontScale}
        >
          Game Rules
        </Text>
        <View style={styles.backSpacer} />
      </View>

      <ScrollView
        testID="rules-screen"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.versionBadge}>
          <Text
            style={styles.versionText}
            numberOfLines={1}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            {`Approved rules · v${RULE_SET_VERSION}`}
          </Text>
        </View>

        {RULE_SECTIONS.map((section) => (
          <View key={section.key} testID={`rules-section-${section.key}`} style={styles.section}>
            <View pointerEvents="none" style={styles.sheen} />
            <Text style={styles.sectionTitle} maxFontSizeMultiplier={layout.maxFontScale}>
              {section.title}
            </Text>
            {section.paragraphs.map((paragraph) => (
              <Text
                key={paragraph}
                style={styles.paragraph}
                maxFontSizeMultiplier={layout.maxFontScale}
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <Text style={styles.footer} maxFontSizeMultiplier={layout.maxFontScale}>
          The rules above are the only rule set this app uses.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  backButton: {
    minHeight: layout.minTouchTarget,
    minWidth: 76,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.hairline,
    borderColor: wood.inlaySoft,
    backgroundColor: control.face,
  },
  backDisabled: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
    opacity: 0.7,
  },
  backText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: '600',
  },
  headerTitle: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.heading,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  backSpacer: {
    width: 76,
  },
  pressed: {
    backgroundColor: control.faceLight,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  versionBadge: {
    alignSelf: 'center',
    borderColor: wood.inlaySoft,
    borderWidth: border.hairline,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(11, 36, 24, 0.55)',
    marginBottom: spacing.xs,
  },
  versionText: {
    color: colors.textMuted,
    fontSize: typography.caption,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  section: {
    backgroundColor: wood.walnut,
    borderRadius: radius.md,
    borderWidth: border.hairline,
    borderColor: wood.walnutLight,
    padding: spacing.md,
    gap: spacing.xs,
    overflow: 'hidden',
    ...elevation.panel,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlaySoft,
  },
  sectionTitle: {
    color: colors.accent,
    fontFamily: fonts.display,
    fontSize: typography.subtitle,
    letterSpacing: 0.3,
  },
  paragraph: {
    color: colors.text,
    fontSize: typography.body,
    lineHeight: 22,
  },
  footer: {
    color: colors.textMuted,
    fontSize: typography.caption,
    textAlign: 'center',
    paddingTop: spacing.sm,
  },
});
