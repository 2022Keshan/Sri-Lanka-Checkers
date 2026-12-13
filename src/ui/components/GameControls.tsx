import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  border,
  colors,
  control,
  fonts,
  layout,
  radius,
  spacing,
  typography,
  wood,
} from '@theme/index';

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

/** Simple recognisable glyphs, each paired with a full text label. */
const ICON: Record<ControlKey, string> = {
  undo: '↶',
  restart: '↻',
  rules: '?',
  menu: '⌂',
};

/**
 * Secondary gameplay controls.
 *
 * A two-column grid, not four equal columns: at 320 dp and larger font scales a
 * four-way split leaves about 60 dp per button, where a single word such as
 * "Restart" cannot wrap and was clipped. Two columns give each label room to
 * stay complete without shrinking the type.
 *
 * An action without a handler is rendered disabled and announced as disabled,
 * so the visual prototype never pretends a feature already works.
 */
export function GameControls({ actions = DEFAULT_ACTIONS, note }: GameControlsProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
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
              <View pointerEvents="none" style={styles.sheen} />
              <Text
                testID={`control-icon-${action.key}`}
                style={[styles.icon, enabled ? styles.iconEnabled : null]}
                maxFontSizeMultiplier={1.2}
              >
                {ICON[action.key]}
              </Text>
              <Text
                style={[styles.label, enabled ? styles.labelEnabled : null]}
                numberOfLines={1}
                maxFontSizeMultiplier={layout.maxFontScale}
              >
                {action.label}
              </Text>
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
    gap: spacing.sm,
  },
  button: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 0,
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
    backgroundColor: control.face,
    borderColor: colors.accentMuted,
  },
  buttonDisabled: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
    opacity: 0.72,
  },
  pressed: {
    backgroundColor: control.faceLight,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlaySoft,
  },
  icon: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontFamily: fonts.display,
  },
  iconEnabled: {
    color: control.glyph,
  },
  label: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  labelEnabled: {
    color: colors.text,
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.micro,
    textAlign: 'center',
    letterSpacing: 0.2,
    paddingHorizontal: spacing.xs,
  },
});
