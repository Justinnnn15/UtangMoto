// FormField.tsx — a label, a text box, and a red error message under it.
// Any normal TextInput setting (secureTextEntry, keyboardType, ...) can be
// passed in and goes straight to the text box.

import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = TextInputProps & {
  label: string;
  error?: string; // shown in red under the box; leave empty when valid
};

export default function FormField({ label, error, style, ...inputProps }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...inputProps}
      />
      {error ? (
        // accessibilityLiveRegion makes TalkBack read the error out loud
        // as soon as it appears.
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
  input: {
    minHeight: MIN_TAP_SIZE,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    fontSize: fontSize.small,
    color: colors.danger,
  },
});
