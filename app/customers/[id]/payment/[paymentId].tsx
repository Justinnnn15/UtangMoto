// Payment details screen: opened by tapping a payment in the profile log.
// Shown like a small paper receipt: the amount paid, the note, and the
// customer's signature at the bottom. Read-only.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import EmptyState from '@/components/EmptyState';
import { DashedRule, Receipt, ReceiptHeading, ReceiptLine } from '@/components/Receipt';
import Screen from '@/components/Screen';
import SignatureImage from '@/components/SignatureImage';
import { getPayment } from '@/db/payments';
import type { Payment } from '@/db/types';
import { formatDate } from '@/lib/dates';
import { formatPeso } from '@/lib/money';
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
      <Stack.Screen options={{ title: 'Payment' }} />
      {payment === undefined ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {payment === null ? <EmptyState title="This entry could not be found" /> : null}
      {payment ? (
        <Receipt>
          <ReceiptHeading title="PAYMENT" right={formatDate(payment.date)} />
          <DashedRule />
          <ReceiptLine label="Amount paid" value={formatPeso(payment.amount_cents)} big />
          {payment.note ? <ReceiptLine label="Note" detail={payment.note} /> : null}
          <DashedRule />
          <Text style={styles.signLabel}>Customer signature</Text>
          <SignatureImage path={payment.signature_path} />
          <Text style={styles.locked}>Signed and locked. To fix a mistake, add a correction.</Text>
        </Receipt>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  signLabel: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  locked: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
});
