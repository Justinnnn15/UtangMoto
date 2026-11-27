// AppButton.tsx — the standard button used on every screen.
// It is always at least 48 dp tall (the brief's minimum tap size) and
// tells screen readers that it is a button and whether it is disabled.

import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = {
  label: string;
  onPress: () => void;
  // "primary" = filled green button for the main action on a screen.
  // "secondary" = outlined button for other actions.
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
};

export default function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: Props) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      // The style function gets "pressed" so the button darkens while held.
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TAP_SIZE,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryLabel: {
    color: colors.onPrimary,
  },
  secondaryLabel: {
    color: colors.primary,
  },
});
