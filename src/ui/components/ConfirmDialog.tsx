import { withClick } from '../../audio/sounds';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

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

export interface ConfirmDialogProps {
  readonly visible: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  /** Distinguished in tests and accessibility trees. */
  readonly testID?: string;
}

/**
 * Small wooden confirmation sheet for destructive actions such as restarting a
 * match or abandoning it. Confirming is never the default: the cancel control is
 * listed first and the dialog can be dismissed with the system back button.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  testID = 'confirm-dialog',
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <View testID={testID} accessible accessibilityRole="alert" style={styles.sheet}>
          <View pointerEvents="none" style={styles.sheen} />
          <Text style={styles.title} maxFontSizeMultiplier={layout.maxFontScale}>
            {title}
          </Text>
          <Text style={styles.message} maxFontSizeMultiplier={layout.maxFontScale}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Pressable
              testID={`${testID}-cancel`}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={withClick(onCancel)}
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                pressed ? styles.pressed : null,
              ]}
            >
              <Text
                style={styles.cancelText}
                numberOfLines={1}
                maxFontSizeMultiplier={layout.maxFontScale}
              >
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              testID={`${testID}-confirm`}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={withClick(onConfirm)}
              style={({ pressed }) => [
                styles.button,
                styles.confirmButton,
                pressed ? styles.pressed : null,
              ]}
            >
              <Text
                style={styles.confirmText}
                numberOfLines={1}
                maxFontSizeMultiplier={layout.maxFontScale}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: wood.walnut,
    borderRadius: radius.md,
    borderWidth: border.hairline,
    borderColor: wood.inlay,
    padding: spacing.md,
    gap: spacing.sm,
    overflow: 'hidden',
    ...elevation.panel,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxs,
    backgroundColor: wood.inlay,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: typography.heading,
    letterSpacing: 0.3,
  },
  message: {
    color: colors.textMuted,
    fontSize: typography.body,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  button: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: border.hairline,
    paddingHorizontal: spacing.sm,
  },
  cancelButton: {
    backgroundColor: control.disabledFace,
    borderColor: control.disabledEdge,
  },
  confirmButton: {
    backgroundColor: colors.danger,
    borderColor: colors.accentMuted,
  },
  pressed: {
    opacity: 0.82,
  },
  cancelText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: '600',
  },
  confirmText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: '700',
  },
});
