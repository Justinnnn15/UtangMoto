// FormField.tsx — a label, a text box, and a red error message under it.
// Any normal TextInput setting (keyboardType, autoComplete, ...) can be
// passed in and goes straight to the text box.
//
// Password fields: pass secureTextEntry and the field gets an eye button
// inside the box that shows or hides the password. It always starts
// hidden, and goes back to hidden when the owner leaves the screen.

import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { passwordToggle } from '@/lib/passwordToggle';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = TextInputProps & {
  label: string;
  error?: string; // shown in red under the box; leave empty when valid
};

export default function FormField({ label, error, style, secureTextEntry, ...inputProps }: Props) {
  const isPassword = secureTextEntry === true;
  const [hidden, setHidden] = useState(true);

  // Hide the password again when this screen loses focus (another screen
  // opens on top, or the owner goes back). The function returned from the
  // effect is the "cleanup" that runs on leaving.
  useFocusEffect(
    useCallback(() => {
      return () => setHidden(true);
    }, []),
  );

  const toggle = passwordToggle(hidden);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {/* The border is drawn on this row, so the eye looks like it sits
          inside the text box. */}
      <View style={[styles.box, error ? styles.boxError : null]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          secureTextEntry={isPassword && hidden}
          {...inputProps}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={toggle.label}
            style={styles.eye}
          >
            <Ionicons name={toggle.icon} size={24} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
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
  box: {
    flexDirection: 'row',
    alignItems: 'stretch', // multi-line notes fill the box's full height
    minHeight: MIN_TAP_SIZE,
    backgroundColor: 'transparent', // same paper as the screen; the border shows the box
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.box,
  },
  boxError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1, // takes all the room the eye button doesn't need
    minHeight: MIN_TAP_SIZE,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
  },
  eye: {
    minWidth: MIN_TAP_SIZE,
    minHeight: MIN_TAP_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontSize: fontSize.small,
    color: colors.danger,
  },
});
