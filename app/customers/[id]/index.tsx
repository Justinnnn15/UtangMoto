// Customer profile screen (brief screen 5): photo, name, address, balance,
// nearest promised pay date, and a log of every utang, payment and
// correction (newest first). Tapping an utang or payment opens its details.

import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import AppButton from '@/components/AppButton';
import CustomerAvatar from '@/components/CustomerAvatar';
import EmptyState from '@/components/EmptyState';
import InfoRow from '@/components/InfoRow';
import LogEntryRow from '@/components/LogEntryRow';
import MoneyText from '@/components/MoneyText';
import PasswordConfirmModal from '@/components/PasswordConfirmModal';
import Screen from '@/components/Screen';
import { listCorrectionsForCustomer } from '@/db/corrections';
import { deleteCustomer, getCustomerSummary, type CustomerSummary } from '@/db/customers';
import { listPaymentsForCustomer } from '@/db/payments';
import { listUtangForCustomer } from '@/db/utang';
import { formatDate } from '@/lib/dates';
import { fileUri } from '@/lib/files';
import { buildLog, type LogEntry } from '@/lib/log';
import { colors, fontSize, spacing } from '@/lib/theme';

export default function CustomerProfileScreen() {
  const db = useSQLiteContext();
  // "id" comes from the [id] part of this file's folder name, as text.
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);

  // undefined = still loading, null = no customer with this id
  const [customer, setCustomer] = useState<CustomerSummary | null | undefined>(undefined);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  // true while the "enter your password to delete" pop-up is open
  const [deleteAsked, setDeleteAsked] = useState(false);

  // Reads the customer and their whole log from the database.
  const load = useCallback(async () => {
    try {
      const summary = await getCustomerSummary(db, customerId);
      const [utangList, payments, corrections] = summary
        ? await Promise.all([
            listUtangForCustomer(db, customerId),
            listPaymentsForCustomer(db, customerId),
            listCorrectionsForCustomer(db, customerId),
          ])
        : [[], [], []];
      setCustomer(summary);
      setLog(buildLog(utangList, payments, corrections));
    } catch {
      setActionError('Could not load this customer.');
      setCustomer(null);
    }
  }, [db, customerId]);

  // Reload whenever the screen comes back into view (for example after
  // editing the customer or saving a new utang).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (customer === undefined) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer' }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }
  if (customer === null) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer' }} />
        <EmptyState title="Customer not found" message={actionError ?? undefined} />
      </Screen>
    );
  }

  // Business rule in CLAUDE.md: a customer who still owes can't be deleted.
  const canDelete = customer.balanceCents === 0;

  // Runs only after PasswordConfirmModal has checked the owner's password.
  async function deleteNow() {
    setDeleteAsked(false);
    setActionError(null);
    try {
      // deleteCustomer checks the balance again, in case it changed.
      await deleteCustomer(db, customerId);
      router.back(); // back to Customers, which reloads without this card
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete the customer.');
    }
  }

  // The profile details sit above the log, inside the same scrolling list,
  // so the whole screen scrolls together.
  const header = (
    <View style={styles.header}>
      <View style={styles.identity}>
        <CustomerAvatar
          name={customer.name}
          photoUri={customer.photo_path ? fileUri(customer.photo_path) : null}
          size={96}
        />
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.address}>{customer.address}</Text>
      </View>

      <InfoRow label="Current balance">
        <MoneyText cents={customer.balanceCents} style={styles.balance} />
      </InfoRow>
      <InfoRow label="Nearest promised pay date">
        {customer.earliestUnpaidPromisedDate
          ? formatDate(customer.earliestUnpaidPromisedDate)
          : 'None (no unpaid utang)'}
      </InfoRow>

      <AppButton
        label="New utang"
        onPress={() => router.push({ pathname: '/customers/[id]/utang/new', params: { id } })}
      />
      <AppButton
        label="Record payment"
        onPress={() => router.push({ pathname: '/customers/[id]/payment/new', params: { id } })}
      />
      <AppButton
        label="Add correction"
        variant="secondary"
        onPress={() => router.push({ pathname: '/customers/[id]/correction/new', params: { id } })}
      />
      <AppButton
        label="Edit customer"
        variant="secondary"
        onPress={() => router.push({ pathname: '/customers/[id]/edit', params: { id } })}
      />

      <Text style={styles.sectionTitle}>Log</Text>
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      {actionError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {actionError}
        </Text>
      ) : null}
      <AppButton
        label="Delete customer"
        variant="danger"
        onPress={() => setDeleteAsked(true)}
        disabled={!canDelete}
      />
      {!canDelete ? (
        <Text style={styles.hint}>A customer can be deleted only when their balance is ₱0.00.</Text>
      ) : null}
    </View>
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: customer.name }} />
      <FlatList
        data={log}
        keyExtractor={(entry) => entry.key}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={<Text style={styles.hint}>Nothing recorded yet.</Text>}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <LogEntryRow
            entry={item}
            onPress={
              item.kind === 'utang'
                ? () =>
                    router.push({
                      pathname: '/customers/[id]/utang/[utangId]',
                      params: { id, utangId: String(item.id) },
                    })
                : item.kind === 'payment'
                  ? () =>
                      router.push({
                        pathname: '/customers/[id]/payment/[paymentId]',
                        params: { id, paymentId: String(item.id) },
                      })
                  : undefined // corrections have no details screen
            }
          />
        )}
      />

      {/* Deleting removes signed records, so the owner must type their
          password first (same as corrections). */}
      <PasswordConfirmModal
        visible={deleteAsked}
        title="Delete customer?"
        message={`This permanently deletes ${customer.name} and their whole log, photo and signatures. This cannot be undone.`}
        confirmLabel="Delete customer"
        danger
        onCancel={() => setDeleteAsked(false)}
        onConfirmed={deleteNow}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  identity: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  address: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  balance: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
  sectionTitle: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.sm,
  },
  separator: {
    height: spacing.sm,
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
  hint: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
});
