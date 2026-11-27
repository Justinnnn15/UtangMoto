// CustomerCard.tsx — one customer in the Customers list: photo or
// initials, name, current balance, and a red "Overdue" tag when they are
// past their promised pay date. Tapping it opens the profile.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CustomerSummary } from '@/db/customers';
import { fileUri } from '@/lib/files';
import { formatPeso } from '@/lib/money';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';
import CustomerAvatar from './CustomerAvatar';
import MoneyText from './MoneyText';

type Props = {
  customer: CustomerSummary;
  onPress: () => void;
};

export default function CustomerCard({ customer, onPress }: Props) {
  const photoUri = customer.photo_path ? fileUri(customer.photo_path) : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      // TalkBack reads the whole card as one sentence.
      accessibilityLabel={`${customer.name}, balance ${formatPeso(customer.balanceCents)}${
        customer.isOverdue ? ', overdue' : ''
      }`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <CustomerAvatar name={customer.name} photoUri={photoUri} />
      {/* flexShrink lets long names wrap instead of pushing off screen. */}
      <View style={styles.details}>
        <Text style={styles.name}>{customer.name}</Text>
        <MoneyText cents={customer.balanceCents} style={styles.balance} />
        {/* The word "Overdue" is shown, not only the red color, so it is
            clear even to people who can't tell colors apart. */}
        {customer.isOverdue ? (
          <View style={styles.overdueTag}>
            <Text style={styles.overdueText}>Overdue</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  details: {
    flex: 1,
    flexShrink: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  balance: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  overdueTag: {
    alignSelf: 'flex-start', // only as wide as the word
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.danger,
  },
  overdueText: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.onDanger, // white on red: about 5.6:1 contrast
  },
});
