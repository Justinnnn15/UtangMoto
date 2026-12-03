// MenuButton.tsx — one full-width row in a menu: a label, an optional grey
// line under it, and a › arrow. Rows are separated by thin ruled lines,
// like a page in a notebook. Used by the Settings menu and the ⋮ menu on
// the customer profile. A quick double tap counts as one tap.

import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { createTapGuard } from '@/lib/tapGuards';
import { colors, fontSize, MIN_TAP_SIZE, RULE_WIDTH, spacing } from '@/lib/theme';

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
  const guard = useRef(createTapGuard()).current;

  return (
    <Pressable
      onPress={() => guard(onPress)}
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
      {showArrow ? (
        <Text style={styles.arrow} importantForAccessibility="no">
          ›
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE + spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
  },
  pressed: {
    backgroundColor: colors.rule,
  },
  disabled: {
    opacity: 0.5,
  },
  texts: {
    flex: 1, // long labels wrap instead of pushing the arrow off screen
    gap: spacing.xs,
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
