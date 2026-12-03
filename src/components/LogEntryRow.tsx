// LogEntryRow.tsx — one line in a customer's log, like a line in the paper
// utang notebook:
//
//   Nov 27, 2026   Utang                     + ₱125.00 ›
//                  2 kg rice, note...
//   ───────────────────────────────────────────────────── (thin rule)
//
// The date is on the left, the amount on the right (fixed-width digits, so
// amounts line up). Utang and payments can be tapped to see their receipt;
// corrections show their reason right in the row.

import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '@/lib/dates';
import type { LogEntry } from '@/lib/log';
import { formatPeso } from '@/lib/money';
import { createTapGuard } from '@/lib/tapGuards';
import { colors, fontSize, MIN_TAP_SIZE, moneyText, RULE_WIDTH, spacing } from '@/lib/theme';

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
  const guard = useRef(createTapGuard()).current;

  // flexWrap: with a very big font the amount moves under the text
  // instead of being cut off.
  const content = (
    <>
      <View style={styles.left}>
        <Text style={styles.date}>{date}</Text>
        <Text style={styles.kind}>{label}</Text>
        {/* Corrections always show their reason; others show their note. */}
        {entry.text ? <Text style={styles.text}>{entry.text}</Text> : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, entry.kind === 'payment' && styles.paymentAmount]}>
          {amount}
        </Text>
        {onPress ? (
          <Text style={styles.arrow} importantForAccessibility="no">
            ›
          </Text>
        ) : null}
      </View>
    </>
  );

  if (!onPress) {
    return (
      <View
        style={styles.row}
        accessible
        accessibilityLabel={`${label}, ${date}, ${amount}. ${entry.text ?? ''}`}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => guard(onPress)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${date}, ${amount}`}
      accessibilityHint="Opens the receipt and signature"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    columnGap: spacing.md,
    rowGap: spacing.xs,
    minHeight: MIN_TAP_SIZE,
    paddingVertical: spacing.sm,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
  },
  pressed: {
    backgroundColor: colors.rule,
  },
  left: {
    flexGrow: 1,
    flexShrink: 1,
    gap: spacing.xs,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: 'auto', // stays on the right, even after wrapping
  },
  date: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    ...moneyText, // dates line up too
  },
  kind: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  text: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  amount: {
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
    ...moneyText,
  },
  paymentAmount: {
    color: colors.primary,
  },
  arrow: {
    fontSize: fontSize.title,
    color: colors.textMuted,
  },
});
