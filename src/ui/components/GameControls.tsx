import { withClick } from '../../audio/sounds';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { border, colors, control, layout, radius, spacing, typography, wood } from '@theme/index';

export type ControlKey = 'undo' | 'restart' | 'rules' | 'sound' | 'hint' | 'menu';

export interface ControlAction {
  readonly key: ControlKey;
  readonly muted?: boolean;
  readonly label: string;
  /** Absent while the action is not implemented; the button renders disabled. */
  readonly onPress?: (() => void) | undefined;
}

export interface GameControlsProps {
  readonly actions?: readonly ControlAction[];
  /** Optional help below the toolbar. */
  readonly note?: string;
}

const DEFAULT_ACTIONS: readonly ControlAction[] = [
  { key: 'undo', label: 'Undo' },
  { key: 'restart', label: 'Restart' },
  { key: 'rules', label: 'Rules' },
  { key: 'sound', label: 'Mute sound' },
  { key: 'menu', label: 'Menu' },
];

/** Simple recognisable glyphs, each paired with a full text label. */
// All icons share a 24 dp canvas and a two-point stroke.
function Glyph({ name, muted, enabled }: { name: ControlKey; muted: boolean; enabled: boolean }) {
  const ink = enabled ? control.edge : colors.textMuted;
  function stroke(x: number, y: number, width: number, height: number, angle = 0) {
    return (
      <View
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width,
          height,
          borderRadius: 1,
          backgroundColor: ink,
          transform: [{ rotate: angle + 'deg' }],
        }}
      />
    );
  }
  const ring = {
    position: 'absolute',
    borderColor: ink,
    borderWidth: 2,
    borderRadius: 12,
    top: 2,
    left: 2,
    width: 20,
    height: 20,
  } as const;
  return (
    <View testID={'control-icon-' + name} pointerEvents="none" style={{ width: 24, height: 24 }}>
      {name === 'hint' && (
        <>
          <View style={{ ...ring, left: 5, width: 14, height: 14 }} />
          {stroke(9, 16, 6, 2)}
          {stroke(10, 20, 4, 2)}
          {stroke(11, 10, 2, 6)}
          {stroke(0, 7, 3, 2)}
          {stroke(21, 7, 3, 2)}
        </>
      )}
      {name === 'menu' && (
        <>
          {stroke(0, 7, 14, 2, -42)}
          {stroke(10, 7, 14, 2, 42)}
          {stroke(4, 10, 2, 11)}
          {stroke(18, 10, 2, 11)}
          {stroke(4, 19, 16, 2)}
          {stroke(10, 14, 4, 6)}
        </>
      )}
      {name === 'rules' && (
        <>
          <View style={ring} />
          {stroke(11, 6, 2, 3)}
          {stroke(11, 11, 2, 7)}
        </>
      )}
      {name === 'undo' && (
        <>
          <View
            style={{
              ...ring,
              left: 4,
              top: 7,
              width: 18,
              height: 14,
              borderLeftWidth: 0,
              borderTopLeftRadius: 0,
              borderBottomLeftRadius: 0,
            }}
          />
          {stroke(1, 5, 8, 2, -45)}
          {stroke(1, 10, 8, 2, 45)}
        </>
      )}
      {name === 'restart' && (
        <>
          <View
            style={{ ...ring, borderTopColor: 'transparent', transform: [{ rotate: '-45deg' }] }}
          />
          {stroke(3, 3, 2, 8)}
          {stroke(3, 9, 8, 2)}
        </>
      )}
      {name === 'sound' && (
        <View testID={muted ? 'speaker-off' : 'speaker-on'}>
          {stroke(1, 9, 6, 7)}
          {stroke(4, 6, 9, 2, -42)}
          {stroke(4, 17, 9, 2, 42)}
          {stroke(11, 4, 2, 17)}
          {muted ? (
            <>
              {stroke(14, 11, 11, 2, 45)}
              {stroke(14, 11, 11, 2, -45)}
            </>
          ) : (
            <View
              style={{
                ...ring,
                top: 4,
                left: 6,
                width: 16,
                height: 16,
                borderLeftColor: 'transparent',
                borderTopColor: 'transparent',
                borderBottomColor: 'transparent',
              }}
            />
          )}
        </View>
      )}
    </View>
  );
}

export function GameControls({ actions = DEFAULT_ACTIONS, note }: GameControlsProps) {
  return (
    <View style={styles.wrapper}>
      <View testID="toolbar" style={actions.length === 6 ? [styles.grid, { gap: 4 }] : styles.grid}>
        {actions.map((action) => {
          const enabled = action.onPress !== undefined;
          return (
            <Pressable
              key={action.key}
              testID={`control-${action.key}`}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              accessibilityState={{ disabled: !enabled }}
              disabled={!enabled}
              onPress={action.key === 'sound' ? action.onPress : withClick(action.onPress)}
              style={({ pressed }) => [
                styles.button,
                actions.length === 6 && { width: 44 },
                enabled ? styles.buttonEnabled : styles.buttonDisabled,
                pressed && enabled ? styles.pressed : null,
              ]}
            >
              <View pointerEvents="none" style={styles.sheen} />
              <Glyph name={action.key} enabled={enabled} muted={!!action.muted} />
            </Pressable>
          );
        })}
      </View>
      {note === undefined ? null : (
        <Text style={styles.note} maxFontSizeMultiplier={layout.maxFontScale}>
          {note}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  button: {
    width: 48,
    borderBottomWidth: 3,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    borderWidth: border.hairline,
    paddingHorizontal: spacing.sm,
    overflow: 'hidden',
  },
  buttonEnabled: {
    backgroundColor: colors.accent,
    borderColor: colors.accentMuted,
  },
  buttonDisabled: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
    opacity: 0.72,
  },
  pressed: {
    backgroundColor: control.amber,
    transform: [{ translateY: 1 }],
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlaySoft,
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.micro,
    textAlign: 'center',
    letterSpacing: 0.2,
    paddingHorizontal: spacing.xs,
  },
});
