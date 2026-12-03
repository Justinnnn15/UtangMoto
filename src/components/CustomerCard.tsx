// CustomerCard.tsx — one customer in the Customers list, as a plain
// notebook line: photo or initials, the name (with a small "Overdue" tag
// under it when late) on the left, and the balance right-aligned.
// A thin ruled line separates the rows. Tapping a row opens the profile.

import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CustomerSummary } from '@/db/customers';
import { fileUri } from '@/lib/files';
import { formatPeso } from '@/lib/money';
import { createTapGuard } from '@/lib/tapGuards';
import { colors, fontSize, MIN_TAP_SIZE, RULE_WIDTH, spacing } from '@/lib/theme';
import CustomerAvatar from './CustomerAvatar';
import MoneyText from './MoneyText';
import OverdueTag from './OverdueTag';

type Props = {
  customer: CustomerSummary;
  onPress: () => void;
  highlighted?: boolean; // true for a moment right after the customer is added
};

export default function CustomerCard({ customer, onPress, highlighted = false }: Props) {
  const photoUri = customer.photo_path ? fileUri(customer.photo_path) : null;
  // A quick double tap opens the profile only once.
  const guard = useRef(createTapGuard()).current;
  const owesNothing = customer.balanceCents === 0;

  return (
    <Pressable
      onPress={() => guard(onPress)}
      accessibilityRole="button"
      // TalkBack reads the whole row as one sentence.
      accessibilityLabel={`${customer.name}, balance ${formatPeso(customer.balanceCents)}${
        customer.isOverdue ? ', overdue' : ''
      }`}
      style={({ pressed }) => [styles.row, highlighted && styles.highlighted, pressed && styles.pressed]}
    >
      <CustomerAvatar name={customer.name} photoUri={photoUri} size={40} />
      {/* flex: 1 gives the name all the room the balance doesn't need;
          long names wrap instead of pushing the balance off screen. */}
      <View style={styles.nameColumn}>
        <Text style={styles.name}>{customer.name}</Text>
        {customer.isOverdue ? <OverdueTag /> : null}
      </View>
      <MoneyText
        cents={customer.balanceCents}
        style={[styles.balance, owesNothing && styles.balanceZero]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE + spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
  },
  // Just added: a light green line, so the owner sees it was saved.
  highlighted: {
    backgroundColor: colors.highlight,
  },
  pressed: {
    backgroundColor: colors.rule,
  },
  nameColumn: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  // The balance is the most important text in the row.
  balance: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'right',
  },
  // ₱0.00 is less important, so it is quieter.
  balanceZero: {
    fontWeight: '400',
    color: colors.textMuted,
  },
});
