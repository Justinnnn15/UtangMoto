// Add correction screen (business rule in CLAUDE.md). Signed utang and
// payments can't be changed, so a mistake is fixed by adding a correction:
// an amount added to or subtracted from the balance, with a reason. The
// owner must re-enter their password before it is saved. Corrections show
// in the customer's log.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import AppButton from '@/components/AppButton';
import ChoiceButtons from '@/components/ChoiceButtons';
import EmptyState from '@/components/EmptyState';
import FormField from '@/components/FormField';
import MoneyText from '@/components/MoneyText';
import PasswordConfirmModal from '@/components/PasswordConfirmModal';
import Screen from '@/components/Screen';
import { insertCorrection } from '@/db/corrections';
import { getCustomerSummary, type CustomerSummary } from '@/db/customers';
import { formatPeso } from '@/lib/money';
import { colors, fontSize, RULE_WIDTH, spacing } from '@/lib/theme';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import { validateCorrectionForm, type CorrectionDirection } from '@/lib/validation';

export default function AddCorrectionScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);

  // undefined = loading, null = not found
  const [customer, setCustomer] = useState<CustomerSummary | null | undefined>(undefined);
  const [direction, setDirection] = useState<CorrectionDirection | null>(null);
  const [amountText, setAmountText] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ direction?: string; amount?: string; reason?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  // The checked, signed amount waiting for the password; null = pop-up closed.
  const [pendingCents, setPendingCents] = useState<number | null>(null);

  useEffect(() => {
    getCustomerSummary(db, customerId)
      .then(setCustomer)
      .catch(() => setCustomer(null));
  }, [db, customerId]);

  // Anything typed or chosen? Then going back asks before discarding.
  // (Hooks must run before the early "return"s below, so this sits here.)
  const hasUnsavedChanges = direction !== null || amountText.trim() !== '' || reason.trim() !== '';
  const leaveWithoutWarning = useUnsavedChangesWarning(
    hasUnsavedChanges,
    'Discard this correction?',
    'The correction you entered has not been saved. If you leave now, it will be lost.',
  );

  if (customer === undefined) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Add correction' }} />
        {/* flex: 1 puts the spinner in the middle of the empty screen */}
        <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} accessibilityLabel="Loading" />
      </Screen>
    );
  }
  if (customer === null) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Add correction' }} />
        <EmptyState title="Customer not found" />
      </Screen>
    );
  }

  const balanceCents = customer.balanceCents;

  // Check the fields, then ask for the password.
  function askForPassword() {
    setSaveError(null);
    const check = validateCorrectionForm(direction, amountText, reason, balanceCents);
    setErrors({ direction: check.directionError, amount: check.amountError, reason: check.reasonError });
    if (check.amountCents !== null) {
      setPendingCents(check.amountCents); // opens the password pop-up
    }
  }

  // Runs only after PasswordConfirmModal has checked the password.
  async function saveCorrection() {
    const amountCents = pendingCents!;
    setPendingCents(null);
    try {
      await insertCorrection(db, { customerId, amountCents, reason });
      leaveWithoutWarning(); // saved, so no "discard?" warning
      router.back(); // to the profile, which shows the correction in the log
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save the correction.');
    }
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Add correction' }} />
      <View style={styles.summary}>
        <Text style={styles.summaryText}>{`${customer.name}'s balance`}</Text>
        <MoneyText cents={balanceCents} style={styles.summaryAmount} />
      </View>
      <Text style={styles.explain}>
        Signed utang and payments can't be changed. If one has a mistake, add a correction here.
        It shows in the log with your reason.
      </Text>

      <ChoiceButtons
        label="What should the correction do?"
        options={[
          { value: 'add', label: 'Add to balance' },
          { value: 'subtract', label: 'Subtract from balance' },
        ]}
        value={direction}
        onChange={setDirection}
        error={errors.direction}
      />
      <FormField
        label="Amount (₱)"
        value={amountText}
        onChangeText={setAmountText}
        error={errors.amount}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      <FormField
        label="Reason"
        value={reason}
        onChangeText={setReason}
        error={errors.reason}
        multiline
        autoCapitalize="sentences"
        placeholder="e.g. Rice was entered as ₱60 instead of ₱55"
      />

      {saveError ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}
      <AppButton label="Save correction" onPress={askForPassword} />

      <PasswordConfirmModal
        visible={pendingCents !== null}
        title="Confirm correction"
        message={
          pendingCents === null
            ? ''
            : `${pendingCents > 0 ? 'Add' : 'Subtract'} ${formatPeso(Math.abs(pendingCents))} ${
                pendingCents > 0 ? 'to' : 'from'
              } ${customer.name}'s balance. New balance: ${formatPeso(balanceCents + pendingCents)}. Corrections can't be changed later.`
        }
        confirmLabel="Save correction"
        onCancel={() => setPendingCents(null)}
        onConfirmed={saveCorrection}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The balance at the top, with a ruled line under it.
  summary: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
  },
  summaryText: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  summaryAmount: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
  explain: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
});
