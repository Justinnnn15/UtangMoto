// MenuButton.tsx — one full-width row in a menu: a label, an optional grey
// line under it, and a › arrow. Used by the Settings menu and the ⋮ menu
// on the customer profile.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = {
  label: string;
  description?: string; // small grey text, e.g. why an item is turned off
  onPress: () => void;
  danger?: boolean; // red label for destructive actions
  disabled?: boolean;
  showArrow?: boolean; // the › arrow (on by default)
};

export default function MenuButton({
  label,
  description,
  onPress,
  danger = false,
  disabled = false,
  showArrow = true,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={description ? `${label}. ${description}` : label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={styles.texts}>
        <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {showArrow ? <Text style={styles.arrow}>›</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE + spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
  texts: {
    flex: 1, // long labels wrap instead of pushing the arrow off screen
    gap: 2,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  danger: {
    color: colors.danger,
  },
  description: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  arrow: {
    fontSize: fontSize.heading,
    color: colors.textMuted,
  },
});
