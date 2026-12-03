// Utang details screen: opened by tapping an utang in the profile log.
// Shown like a small paper receipt: every item with its line total, a
// dashed divider, the total, the promised date and note, and the
// customer's signature at the bottom. Signed utang are read-only.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import EmptyState from '@/components/EmptyState';
import { DashedRule, Receipt, ReceiptHeading, ReceiptLine } from '@/components/Receipt';
import Screen from '@/components/Screen';
import SignatureImage from '@/components/SignatureImage';
import { getUtangWithItems, type UtangWithItems } from '@/db/utang';
import { formatDate } from '@/lib/dates';
import { formatPeso, lineTotalCents } from '@/lib/money';
import { colors, fontSize } from '@/lib/theme';

export default function UtangDetailsScreen() {
  const db = useSQLiteContext();
  const { utangId } = useLocalSearchParams<{ id: string; utangId: string }>();
  // undefined = loading, null = not found
  const [utang, setUtang] = useState<UtangWithItems | null | undefined>(undefined);

  useEffect(() => {
    getUtangWithItems(db, Number(utangId))
      .then(setUtang)
      .catch(() => setUtang(null));
  }, [db, utangId]);

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Utang' }} />
      {utang === undefined ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {utang === null ? <EmptyState title="This entry could not be found" /> : null}
      {utang ? (
        <Receipt>
          <ReceiptHeading title="UTANG" right={formatDate(utang.date)} />
          {utang.items.map((item) => (
            <ReceiptLine
              key={item.id}
              label={item.item_name}
              detail={`${item.quantity} × ${formatPeso(item.unit_price_cents)}`}
              value={formatPeso(lineTotalCents(item.quantity, item.unit_price_cents))}
            />
          ))}
          <DashedRule />
          <ReceiptLine label="Total" value={formatPeso(utang.total_cents)} big />
          <ReceiptLine label="Promised to pay by" value={formatDate(utang.promised_date)} />
          {utang.note ? <ReceiptLine label="Note" detail={utang.note} /> : null}
          <DashedRule />
          <Text style={styles.signLabel}>Customer signature</Text>
          <SignatureImage path={utang.signature_path} />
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
