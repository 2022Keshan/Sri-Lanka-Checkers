import { StyleSheet, Text, View } from 'react-native';

import type { Color } from '@core/index';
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

import { Piece } from './Piece';
import { WoodGrain } from './Texture';

export interface PlayerPanelProps {
  readonly color: Color;
  /** Display name; falls back to the side's colour name. */
  readonly name?: string | undefined;
  /** Men and kings still on the board, supplied by the engine. */
  readonly piecesRemaining: number;
  /** Pieces this side has captured from the opponent. */
  readonly captured: number;
  /** Highlights the panel when it is this side's turn. */
  readonly isActive: boolean;
}

const SIDE_LABEL: Record<Color, string> = { ivory: 'Ivory', ebony: 'Ebony' };
export const TURN_LABEL = { active: 'YOUR TURN', idle: 'WAITING' } as const;

/**
 * Player card above and below the board: side indicator, remaining material and
 * the active-turn marker. All numbers arrive as props; no counting happens here.
 *
 * M4.1-R2 gives the card a compact walnut face with a gold edge for the active
 * side. Layout notes from R1 still apply: the status pill sizes to its content
 * and never shrinks, so its word stays complete; the name block yields space and
 * ellipsises instead.
 */
export function PlayerPanel({
  color,
  name,
  piecesRemaining,
  captured,
  isActive,
}: PlayerPanelProps) {
  const custom = name && name !== SIDE_LABEL[color];
  const displayName = custom ? SIDE_LABEL[color] + ' · ' + name : SIDE_LABEL[color];
  const status = isActive ? TURN_LABEL.active : TURN_LABEL.idle;

  return (
    <View
      testID={`player-panel-${color}`}
      accessible
      accessibilityLabel={`${displayName}, ${piecesRemaining} pieces remaining, ${captured} captured, ${
        isActive ? 'to move' : 'waiting'
      }`}
      style={[styles.panel, isActive ? styles.activePanel : null]}
    >
      <WoodGrain tone="walnut" lines={3} />
      <View style={styles.identity}>
        <View style={[styles.pieceChip, isActive ? styles.pieceChipActive : null]}>
          <Piece color={color} king={false} size={24} />
        </View>
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={layout.maxFontScale}>
            {custom ? (
              <>
                {SIDE_LABEL[color]} · <Text>{name}</Text>
              </>
            ) : (
              displayName
            )}
          </Text>
          <Text style={styles.meta} numberOfLines={2} maxFontSizeMultiplier={layout.maxFontScale}>
            {`${piecesRemaining} pieces · ${captured} captured`}
          </Text>
        </View>
      </View>

      <View style={[styles.turnBadge, isActive ? styles.turnBadgeActive : styles.turnBadgeIdle]}>
        <View style={[styles.turnDot, isActive ? styles.turnDotActive : null]} />
        <Text
          style={[styles.turnText, isActive ? styles.turnTextActive : null]}
          numberOfLines={1}
          maxFontSizeMultiplier={layout.maxFontScale}
        >
          {status}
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
    gap: spacing.xs,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    backgroundColor: wood.walnut,
    borderRadius: radius.md,
    borderWidth: border.hairline,
    borderColor: wood.walnutLight,
    minHeight: 42,
    overflow: 'hidden',
    ...elevation.panel,
  },
  activePanel: {
    borderColor: colors.accent,
    borderWidth: border.thin,
    backgroundColor: colors.backgroundDeep,
    ...elevation.gold,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
    minWidth: 0,
  },
  pieceChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: border.hairline,
    borderColor: wood.walnutLight,
    backgroundColor: control.edge,
    flexShrink: 0,
  },
  pieceChipActive: {
    borderColor: wood.inlay,
  },
  names: {
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.heading - 2,
    letterSpacing: 0.3,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption,
    marginTop: 0,
  },
  turnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxs + 1,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: border.hairline,
    flexShrink: 0,
  },
  turnBadgeActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  turnBadgeIdle: {
    borderColor: wood.walnutLight,
    backgroundColor: control.disabledFace,
  },
  turnDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.textMuted,
    flexShrink: 0,
  },
  turnDotActive: {
    backgroundColor: colors.backgroundDeep,
  },
  turnText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  turnTextActive: {
    color: colors.backgroundDeep,
  },
});
