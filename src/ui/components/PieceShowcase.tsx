import { StyleSheet, Text, View } from 'react-native';

import type { Color } from '@core/index';
import { border, colors, layout, radius, spacing, typography, wood } from '@theme/index';

import { Piece } from './Piece';
import { WoodGrain } from './Texture';

interface ShowcaseEntry {
  readonly color: Color;
  readonly king: boolean;
  readonly label: string;
}

const ENTRIES: readonly ShowcaseEntry[] = [
  { color: 'ivory', king: false, label: 'Ivory man' },
  { color: 'ivory', king: true, label: 'Ivory king' },
  { color: 'ebony', king: false, label: 'Ebony man' },
  { color: 'ebony', king: true, label: 'Ebony king' },
];

/**
 * Design-reference strip showing all four piece appearances.
 *
 * Development-only: retained for the visual approval process and removed from
 * the production gameplay screen when promoted pieces ship in M4.3. The
 * starting position contains only men, so this strip exists purely so the king
 * treatment can be reviewed on a phone before then.
 */
export function PieceShowcase() {
  return (
    <View style={styles.card} testID="piece-showcase">
      <WoodGrain tone="walnut" lines={3} />
      <Text style={styles.heading} numberOfLines={1} maxFontSizeMultiplier={layout.maxFontScale}>
        Piece set preview
      </Text>
      <View style={styles.row}>
        {ENTRIES.map((entry) => (
          <View
            key={entry.label}
            style={styles.item}
            accessible
            accessibilityLabel={entry.label}
          >
            <Piece color={entry.color} king={entry.king} size={34} />
            <Text
              style={styles.label}
              numberOfLines={1}
              maxFontSizeMultiplier={layout.maxFontScale}
            >
              {entry.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: wood.walnut,
    borderWidth: border.hairline,
    borderColor: wood.walnutLight,
    borderRadius: radius.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    gap: spacing.xxs,
    overflow: 'hidden',
  },
  heading: {
    color: colors.accent,
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.micro,
  },
});
