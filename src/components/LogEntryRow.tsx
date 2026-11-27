// LogEntryRow.tsx — one line in a customer's log: an utang, a payment or a
// correction, with its date and amount. Utang and payments can be tapped to
// see their details; corrections show their reason right in the row.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '@/lib/dates';
import type { LogEntry } from '@/lib/log';
import { formatPeso } from '@/lib/money';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

type Props = {
  entry: LogEntry;
  onPress?: () => void; // leave out for corrections (no details screen)
};

const KIND_LABEL = { utang: 'Utang', payment: 'Payment', correction: 'Correction' };

// How each kind changes the balance, shown in front of the amount:
// utang adds (+), a payment subtracts (−), a correction can do either.
function signedAmount(entry: LogEntry): string {
  if (entry.kind === 'payment') {
    return `− ${formatPeso(entry.amountCents)}`;
  }
  if (entry.amountCents < 0) {
    return `− ${formatPeso(-entry.amountCents)}`;
  }
  return `+ ${formatPeso(entry.amountCents)}`;
}

export default function LogEntryRow({ entry, onPress }: Props) {
  const label = KIND_LABEL[entry.kind];
  const amount = signedAmount(entry);
  const date = formatDate(entry.date);

  const content = (
    <>
      <View style={styles.topLine}>
        <Text style={styles.kind}>{label}</Text>
        <Text style={[styles.amount, entry.kind === 'payment' && styles.paymentAmount]}>
          {amount}
        </Text>
      </View>
      <Text style={styles.date}>{date}</Text>
      {/* Corrections always show their reason; others show their note. */}
      {entry.text ? <Text style={styles.text}>{entry.text}</Text> : null}
      {onPress ? <Text style={styles.more}>View details ›</Text> : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={`${label}, ${date}, ${amount}. ${entry.text ?? ''}`}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${date}, ${amount}`}
      accessibilityHint="Opens the details and signature"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TAP_SIZE,
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  // Kind on the left, amount on the right; wraps to two lines if the
  // font is very large instead of running off the screen.
  topLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kind: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  amount: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  paymentAmount: {
    color: colors.primary,
  },
  date: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  text: {
    fontSize: fontSize.small,
    color: colors.text,
  },
  more: {
    fontSize: fontSize.small,
    color: colors.primary,
    fontWeight: '600',
  },
});
