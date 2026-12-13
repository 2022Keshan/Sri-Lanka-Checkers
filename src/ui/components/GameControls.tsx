import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, layout, radius, spacing, typography } from '@theme/index';

export type ControlKey = 'undo' | 'restart' | 'rules' | 'menu';

export interface ControlAction {
  readonly key: ControlKey;
  readonly label: string;
  /** Absent while the action is not implemented; the button renders disabled. */
  readonly onPress?: (() => void) | undefined;
}

export interface GameControlsProps {
  readonly actions?: readonly ControlAction[];
  /** Explains why every control is inactive during the visual prototype. */
  readonly note?: string;
}

const DEFAULT_ACTIONS: readonly ControlAction[] = [
  { key: 'undo', label: 'Undo' },
  { key: 'restart', label: 'Restart' },
  { key: 'rules', label: 'Rules' },
  { key: 'menu', label: 'Menu' },
];

/**
 * Secondary gameplay controls.
 *
 * An action without a handler is rendered disabled and announced as disabled,
 * so the visual prototype never pretends a feature already works.
 */
export function GameControls({ actions = DEFAULT_ACTIONS, note }: GameControlsProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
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
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.button,
                enabled ? styles.buttonEnabled : styles.buttonDisabled,
                pressed && enabled ? styles.pressed : null,
              ]}
            >
              <Text style={[styles.label, enabled ? styles.labelEnabled : null]}>
                {action.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {note === undefined ? null : (
        <Text style={styles.note} numberOfLines={2}>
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
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
  },
  buttonEnabled: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.accentMuted,
  },
  buttonDisabled: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  labelEnabled: {
    color: colors.text,
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.micro,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
