// Payment details screen: opened by tapping a payment in the profile log.
// Shows the date, amount, note and the customer's signature. Read-only.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import EmptyState from '@/components/EmptyState';
import InfoRow from '@/components/InfoRow';
import MoneyText from '@/components/MoneyText';
import Screen from '@/components/Screen';
import SignatureImage from '@/components/SignatureImage';
import { getPayment } from '@/db/payments';
import type { Payment } from '@/db/types';
import { formatDate } from '@/lib/dates';
import { colors, fontSize } from '@/lib/theme';

export default function PaymentDetailsScreen() {
  const db = useSQLiteContext();
  const { paymentId } = useLocalSearchParams<{ id: string; paymentId: string }>();
  // undefined = loading, null = not found
  const [payment, setPayment] = useState<Payment | null | undefined>(undefined);

  useEffect(() => {
    getPayment(db, Number(paymentId))
      .then(setPayment)
      .catch(() => setPayment(null));
  }, [db, paymentId]);

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Payment details' }} />
      {payment === undefined ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {payment === null ? <EmptyState title="Entry not found" /> : null}
      {payment ? (
        <>
          <InfoRow label="Date">{formatDate(payment.date)}</InfoRow>
          <InfoRow label="Amount paid">
            <MoneyText cents={payment.amount_cents} style={styles.amount} />
          </InfoRow>
          {payment.note ? <InfoRow label="Note">{payment.note}</InfoRow> : null}

          <Text style={styles.sectionTitle}>Customer signature</Text>
          <SignatureImage path={payment.signature_path} />
          <Text style={styles.locked}>
            Signed entries are locked. To fix a mistake, add a correction.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
  sectionTitle: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  locked: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
});
