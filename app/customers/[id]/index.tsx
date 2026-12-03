// Customer profile screen (brief screen 5). Kept short so the log shows
// without scrolling:
//   - a small header: photo on the left, name and address beside it
//   - the balance, big (the most important number), with the nearest
//     promised date and the Overdue tag
//   - two main buttons side by side: New utang and Record payment
//   - the log of utang, payments and corrections (newest first)
// Less-used actions (Edit, Add correction, Delete) are in the ⋮ menu at
// the top right.

import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import ActionMenu from '@/components/ActionMenu';
import AppButton from '@/components/AppButton';
import CustomerAvatar from '@/components/CustomerAvatar';
import EmptyState from '@/components/EmptyState';
import LogEntryRow from '@/components/LogEntryRow';
import MoneyText from '@/components/MoneyText';
import OverdueTag from '@/components/OverdueTag';
import PasswordConfirmModal from '@/components/PasswordConfirmModal';
import Screen from '@/components/Screen';
import { listCorrectionsForCustomer } from '@/db/corrections';
import { deleteCustomer, getCustomerSummary, type CustomerSummary } from '@/db/customers';
import { listPaymentsForCustomer } from '@/db/payments';
import { listUtangForCustomer } from '@/db/utang';
import { formatDate } from '@/lib/dates';
import { fileUri } from '@/lib/files';
import { buildLog, type LogEntry } from '@/lib/log';
import { colors, fontSize, MIN_TAP_SIZE, RULE_WIDTH, spacing } from '@/lib/theme';

export default function CustomerProfileScreen() {
  const db = useSQLiteContext();
  // "id" comes from the [id] part of this file's folder name, as text.
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);

  // undefined = still loading, null = no customer with this id
  const [customer, setCustomer] = useState<CustomerSummary | null | undefined>(undefined);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
        {/* flex: 1 puts the spinner in the middle of the empty screen */}
        <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} accessibilityLabel="Loading" />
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

  // Everything above the log. It scrolls together with the log, so on a
  // small or sideways screen nothing gets stuck in place.
  const header = (
    <View style={styles.header}>
      {/* Photo on the left, name and address beside it. */}
      <View style={styles.identity}>
        <CustomerAvatar
          name={customer.name}
          photoUri={customer.photo_path ? fileUri(customer.photo_path) : null}
          size={64}
        />
        <View style={styles.identityText}>
          <Text style={styles.name}>{customer.name}</Text>
          <Text style={styles.address}>{customer.address}</Text>
        </View>
      </View>

      {/* The numbers that matter, between two ruled lines. */}
      <View style={styles.balanceBlock}>
        <Text style={styles.balanceLabel}>Balance</Text>
        <MoneyText cents={customer.balanceCents} style={styles.balance} />
        <View style={styles.promisedRow}>
          <Text style={styles.promised}>
            {customer.earliestUnpaidPromisedDate
              ? `Promised to pay by ${formatDate(customer.earliestUnpaidPromisedDate)}`
              : 'Nothing owed'}
          </Text>
          {customer.isOverdue ? <OverdueTag /> : null}
        </View>
      </View>

      {/* The two everyday actions, side by side. On a narrow screen or with
          a very big font they wrap onto two lines (flexWrap). */}
      <View style={styles.mainButtons}>
        <View style={styles.mainButton}>
          <AppButton
            label="New utang"
            onPress={() => router.push({ pathname: '/customers/[id]/utang/new', params: { id } })}
          />
        </View>
        <View style={styles.mainButton}>
          <AppButton
            label="Record payment"
            variant="secondary"
            onPress={() => router.push({ pathname: '/customers/[id]/payment/new', params: { id } })}
          />
        </View>
      </View>

      {actionError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {actionError}
        </Text>
      ) : null}

      <Text style={styles.sectionTitle} accessibilityRole="header">
        LOG
      </Text>
    </View>
  );

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: customer.name,
          // The ⋮ button: 48 × 48 so it is easy to tap.
          headerRight: () => (
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="More actions"
              style={styles.menuButton}
            >
              <Text style={styles.menuButtonText} maxFontSizeMultiplier={1.5}>
                ⋮
              </Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={log}
        keyExtractor={(entry) => entry.key}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.hint}>No utang or payments yet.</Text>}
        contentContainerStyle={styles.listContent}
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

      <ActionMenu
        visible={menuOpen}
        title={customer.name}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: 'Edit customer',
            onPress: () => router.push({ pathname: '/customers/[id]/edit', params: { id } }),
          },
          {
            label: 'Add correction',
            description: 'Fix a mistake in a signed entry',
            onPress: () => router.push({ pathname: '/customers/[id]/correction/new', params: { id } }),
          },
          {
            label: 'Delete customer',
            // Shown but turned off while they owe, with the reason.
            description: canDelete ? 'Needs your password' : 'Only when the balance is ₱0.00',
            danger: true,
            disabled: !canDelete,
            onPress: () => setDeleteAsked(true),
          },
        ]}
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
  menuButton: {
    minWidth: MIN_TAP_SIZE,
    minHeight: MIN_TAP_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButtonText: {
    color: colors.text,
    fontSize: fontSize.heading,
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: spacing.lg,
  },
  header: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityText: {
    flex: 1, // long names and addresses wrap beside the photo
    gap: 2,
  },
  name: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
  address: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  balanceBlock: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderTopWidth: RULE_WIDTH,
    borderBottomWidth: RULE_WIDTH,
    borderColor: colors.rule,
  },
  balanceLabel: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  balance: {
    fontSize: fontSize.balance,
    fontWeight: '700',
    color: colors.text,
  },
  promisedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  promised: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  mainButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mainButton: {
    flexGrow: 1,
    flexBasis: '40%', // two per row when they fit, otherwise one per row
  },
  sectionTitle: {
    fontSize: fontSize.small,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textMuted,
    paddingTop: spacing.sm,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
    paddingBottom: spacing.xs,
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
  hint: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    paddingVertical: spacing.md,
  },
});
