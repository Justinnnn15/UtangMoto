// DateField.tsx — a form field that opens Android's calendar when tapped.
// Shows the chosen date like "Nov 27, 2026", and a red error under it.

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate, parseISODate, todayISO } from '@/lib/dates';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = {
  label: string;
  value: string | null; // 'YYYY-MM-DD', or null when nothing is chosen yet
  onChange: (isoDate: string) => void;
  minimumDate?: Date; // days before this are greyed out in the calendar
  maximumDate?: Date; // days after this are greyed out
  error?: string;
};

export default function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
}: Props) {
  function openCalendar() {
    DateTimePickerAndroid.open({
      value: value ? parseISODate(value) : new Date(),
      mode: 'date',
      minimumDate,
      maximumDate,
      onChange: (event, date) => {
        // 'set' = the owner pressed OK. 'dismissed' = they cancelled.
        if (event.type === 'set' && date) {
          onChange(todayISO(date)); // todayISO turns any Date into 'YYYY-MM-DD'
        }
      },
    });
  }

  const shown = value ? formatDate(value) : 'Tap to choose a date';

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={openCalendar}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        accessibilityHint="Opens a calendar"
        style={({ pressed }) => [styles.box, error ? styles.boxError : null, pressed && styles.pressed]}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>{shown}</Text>
      </Pressable>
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
  box: {
    minHeight: MIN_TAP_SIZE,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'transparent', // same paper as the screen; the border shows the box
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.box,
  },
  boxError: {
    borderColor: colors.danger,
  },
  pressed: {
    opacity: 0.7,
  },
  value: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  placeholder: {
    color: colors.textMuted,
  },
  error: {
    fontSize: fontSize.small,
    color: colors.danger,
  },
});
