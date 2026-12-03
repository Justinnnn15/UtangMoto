// AppButton.tsx — the standard button used on every screen.
// It is always at least 48 dp tall (the brief's minimum tap size) and
// tells screen readers that it is a button and whether it is disabled.

import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = {
  label: string;
  onPress: () => void;
  // "primary"   = filled green button for the main action on a screen.
  // "secondary" = green outline, for other actions.
  // "danger"    = red outline, for actions that delete something.
  // "link"      = green text with no box, for small extra actions such as
  //               "Forgot password?" (still a full 48 dp tap area).
  variant?: 'primary' | 'secondary' | 'danger' | 'link';
  disabled?: boolean;
};

export default function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      // The style function gets "pressed" so the button fades while held.
      style={({ pressed }) => [
        styles.base,
        buttonStyles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, labelStyles[variant]]}>{label}</Text>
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
});

// One box style and one text style per variant.
const buttonStyles = StyleSheet.create({
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.danger },
  link: { backgroundColor: 'transparent' },
});

const labelStyles = StyleSheet.create({
  primary: { color: colors.onPrimary },
  secondary: { color: colors.primary },
  danger: { color: colors.danger },
  link: { color: colors.primary, textDecorationLine: 'underline' },
});
