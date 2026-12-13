import { StyleSheet, Text, View } from 'react-native';

import type { Color } from '@core/index';
import { colors, radius, spacing, typography } from '@theme/index';

import { Piece } from './Piece';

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
 * The starting position contains only men, so this strip exists purely so the
 * king treatment can be reviewed on a phone before M4.3 implements promoted
 * pieces in play.
 */
export function PieceShowcase() {
  return (
    <View style={styles.card} testID="piece-showcase">
      <Text style={styles.heading}>Piece set preview</Text>
      <View style={styles.row}>
        {ENTRIES.map((entry) => (
          <View
            key={entry.label}
            style={styles.item}
            accessible
            accessibilityLabel={entry.label}
          >
            <Piece color={entry.color} king={entry.king} size={38} />
            <Text style={styles.label} numberOfLines={1}>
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  heading: {
    color: colors.textMuted,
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
