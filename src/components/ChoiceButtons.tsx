// ChoiceButtons.tsx — a row of buttons where exactly one can be picked
// (like radio buttons). The picked one gets a green border, a light green
// fill and a ✓, so it is clear without relying on color alone.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Option<Value extends string> = {
  value: Value;
  label: string;
};

type Props<Value extends string> = {
  label: string;
  options: Option<Value>[];
  value: Value | null; // null = nothing picked yet
  onChange: (value: Value) => void;
  error?: string;
};

export default function ChoiceButtons<Value extends string>({
  label,
  options,
  value,
  onChange,
  error,
}: Props<Value>) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      {/* Side by side when there's room, stacked when narrow (flexWrap). */}
      <View style={styles.options}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                {selected ? `✓ ${option.label}` : option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    flexGrow: 1,
    flexBasis: '40%',
    minHeight: MIN_TAP_SIZE,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent', // same paper as the screen; the border shows the box
  },
  optionSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.highlight,
  },
  optionText: {
    fontSize: fontSize.body,
    color: colors.text,
    textAlign: 'center',
  },
  optionTextSelected: {
    fontWeight: '700',
    color: colors.primary,
  },
  error: {
    fontSize: fontSize.small,
    color: colors.danger,
  },
});
