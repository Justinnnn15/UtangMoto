// Record payment screen (brief screen 7). Two steps:
//   1. Amount (more than 0, not more than the balance), date (today unless
//      changed), optional note.
//   2. The customer signs. Save is disabled until there is a signature.
//      Once saved, the payment is locked.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import AppButton from '@/components/AppButton';
import DateField from '@/components/DateField';
import EmptyState from '@/components/EmptyState';
import FormField from '@/components/FormField';
import MoneyText from '@/components/MoneyText';
import Screen from '@/components/Screen';
import SignaturePad from '@/components/SignaturePad';
import { getCustomerSummary, type CustomerSummary } from '@/db/customers';
import { insertPayment } from '@/db/payments';
import { formatDate, parseISODate, todayISO } from '@/lib/dates';
import { deleteFile, saveSignature } from '@/lib/files';
import { formatPeso } from '@/lib/money';
import { colors, fontSize, radius, spacing } from '@/lib/theme';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import { validatePaymentForm } from '@/lib/validation';

export default function RecordPaymentScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);

  // undefined = loading, null = not found
  const [customer, setCustomer] = useState<CustomerSummary | null | undefined>(undefined);
  const [step, setStep] = useState<'details' | 'sign'>('details');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState<string | null>(todayISO()); // defaults to today
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>(undefined);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [amountCents, setAmountCents] = useState(0); // checked amount, used after signing
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    getCustomerSummary(db, customerId)
      .then(setCustomer)
      .catch(() => setCustomer(null));
  }, [db, customerId]);

  // Anything typed or changed? Then going back asks before discarding.
  // (Hooks must run before the early "return"s below, so this sits here.)
  const hasUnsavedChanges = amountText.trim() !== '' || note.trim() !== '' || date !== todayISO();
  const leaveWithoutWarning = useUnsavedChangesWarning(
    hasUnsavedChanges,
    'Discard this payment?',
    'The payment you entered has not been saved. If you leave now, it will be lost.',
  );

  if (customer === undefined) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Record payment' }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }
  if (customer === null) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Record payment' }} />
        <EmptyState title="Customer not found" />
      </Screen>
    );
  }
  if (customer.balanceCents <= 0) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Record payment' }} />
        <EmptyState title="Nothing to pay" message={`${customer.name} has a balance of ₱0.00.`} />
      </Screen>
    );
  }

  const balanceCents = customer.balanceCents;

  // Step 1 -> 2: check the fields first; red messages show what to fix.
  function goToSignature() {
    const check = validatePaymentForm(amountText, date, balanceCents, todayISO());
    setAmountError(check.amountError);
    setDateError(check.dateError);
    if (check.amountCents !== null) {
      setAmountCents(check.amountCents);
      setStep('sign');
    }
  }

  // Called by SignaturePad with the signature picture.
  async function savePayment(signatureDataUrl: string) {
    // 1. Save the signature file FIRST, so the row never points at nothing.
    const signaturePath = await saveSignature(signatureDataUrl, 'payment');
    try {
      // 2. Save the payment. insertPayment checks the balance once more.
      await insertPayment(db, {
        customerId,
        date: date!, // checked in goToSignature
        amountCents,
        note: note.trim() === '' ? null : note,
        signaturePath,
      });
    } catch (error) {
      deleteFile(signaturePath);
      throw error; // SignaturePad shows the message in red
    }
    leaveWithoutWarning(); // saved, so no "discard?" warning
    router.back(); // to the profile, which reloads with the new balance
  }

  if (step === 'sign') {
    return (
      <Screen scroll scrollEnabled={!drawing}>
        <Stack.Screen options={{ title: 'Customer signature' }} />
        <View style={styles.summary}>
          <Text style={styles.summaryText}>{`${customer.name} pays:`}</Text>
          <MoneyText cents={amountCents} style={styles.summaryAmount} />
          <Text style={styles.summaryText}>{`on ${formatDate(date!)}`}</Text>
          <Text style={styles.summaryText}>
            {`Balance after payment: ${formatPeso(balanceCents - amountCents)}`}
          </Text>
        </View>
        <SignaturePad saveLabel="Save payment" onSave={savePayment} onDrawingChange={setDrawing} />
        <AppButton label="Back to payment details" variant="secondary" onPress={() => setStep('details')} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Record payment' }} />
      <View style={styles.summary}>
        <Text style={styles.summaryText}>{`${customer.name} owes`}</Text>
        <MoneyText cents={balanceCents} style={styles.summaryAmount} />
      </View>

      <FormField
        label="Amount paid (₱)"
        value={amountText}
        onChangeText={setAmountText}
        error={amountError}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      <DateField
        label="Payment date"
        value={date}
        onChange={setDate}
        maximumDate={new Date()} // a payment can't happen in the future
        error={dateError}
      />
      <FormField
        label="Note (optional)"
        value={note}
        onChangeText={setNote}
        multiline
        autoCapitalize="sentences"
      />
      <AppButton label="Next: customer signature" onPress={goToSignature} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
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
});
