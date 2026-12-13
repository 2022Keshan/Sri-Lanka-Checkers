import { StyleSheet, Text, View } from 'react-native';

import type { Color } from '@core/index';
import { colors, elevation, fonts, radius, spacing, typography } from '@theme/index';

import { Piece } from './Piece';

export interface PlayerPanelProps {
  readonly color: Color;
  /** Display name; falls back to the side's colour name. */
  readonly name?: string;
  /** Men and kings still on the board, supplied by the engine. */
  readonly piecesRemaining: number;
  /** Pieces this side has captured from the opponent. */
  readonly captured: number;
  /** Highlights the panel when it is this side's turn. */
  readonly isActive: boolean;
}

const SIDE_LABEL: Record<Color, string> = { ivory: 'Ivory', ebony: 'Ebony' };

/**
 * Player card above and below the board: side indicator, remaining material and
 * the active-turn marker. All numbers arrive as props; no counting happens here.
 */
export function PlayerPanel({
  color,
  name,
  piecesRemaining,
  captured,
  isActive,
}: PlayerPanelProps) {
  const displayName = name ?? SIDE_LABEL[color];

  return (
    <View
      testID={`player-panel-${color}`}
      accessible
      accessibilityLabel={`${displayName}, ${piecesRemaining} pieces remaining, ${captured} captured, ${
        isActive ? 'to move' : 'waiting'
      }`}
      style={[styles.panel, isActive ? styles.activePanel : null]}
    >
      <View style={styles.identity}>
        <View style={styles.pieceChip}>
          <Piece color={color} king={false} size={26} />
        </View>
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {piecesRemaining} pieces · {captured} captured
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.turnBadge,
          isActive ? styles.turnBadgeActive : styles.turnBadgeIdle,
        ]}
      >
        <View style={[styles.turnDot, isActive ? styles.turnDotActive : null]} />
        <Text style={[styles.turnText, isActive ? styles.turnTextActive : null]}>
          {isActive ? 'To move' : 'Waiting'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 62,
  },
  activePanel: {
    borderColor: colors.accentMuted,
    backgroundColor: colors.surfaceRaised,
    ...elevation.panel,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  pieceChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  names: {
    flexShrink: 1,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.heading,
    letterSpacing: 0.3,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption,
    marginTop: 1,
  },
  turnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  turnBadgeActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  turnBadgeIdle: {
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  turnDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.textMuted,
  },
  turnDotActive: {
    backgroundColor: colors.accent,
  },
  turnText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  turnTextActive: {
    color: colors.text,
  },
});
