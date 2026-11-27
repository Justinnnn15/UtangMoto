// Utang details screen: opened by tapping an utang in the profile log.
// Shows the dates, every item with its line total, the grand total, the
// note and the customer's signature. Signed utang are read-only.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import EmptyState from '@/components/EmptyState';
import InfoRow from '@/components/InfoRow';
import MoneyText from '@/components/MoneyText';
import Screen from '@/components/Screen';
import SignatureImage from '@/components/SignatureImage';
import { getUtangWithItems, type UtangWithItems } from '@/db/utang';
import { formatDate } from '@/lib/dates';
import { formatPeso, lineTotalCents } from '@/lib/money';
import { colors, fontSize, radius, spacing } from '@/lib/theme';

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
      <Stack.Screen options={{ title: 'Utang details' }} />
      {utang === undefined ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {utang === null ? <EmptyState title="Entry not found" /> : null}
      {utang ? (
        <>
          <InfoRow label="Date">{formatDate(utang.date)}</InfoRow>
          <InfoRow label="Promised pay date">{formatDate(utang.promised_date)}</InfoRow>

          <Text style={styles.sectionTitle}>Items</Text>
          {utang.items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.itemName}>{item.item_name}</Text>
              {/* e.g. "3 × ₱12.50 = ₱37.50" */}
              <Text style={styles.itemMath}>
                {`${item.quantity} × ${formatPeso(item.unit_price_cents)} = ${formatPeso(
                  lineTotalCents(item.quantity, item.unit_price_cents),
                )}`}
              </Text>
            </View>
          ))}

          <InfoRow label="Total">
            <MoneyText cents={utang.total_cents} style={styles.total} />
          </InfoRow>
          {utang.note ? <InfoRow label="Note">{utang.note}</InfoRow> : null}

          <Text style={styles.sectionTitle}>Customer signature</Text>
          <SignatureImage path={utang.signature_path} />
          <Text style={styles.locked}>
            Signed entries are locked. To fix a mistake, add a correction.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  item: {
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemName: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  itemMath: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  total: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
  locked: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
});
