// New utang screen (brief screen 6). Two steps:
//   1. Items: item rows (name, quantity, unit price) with line totals and a
//      grand total, the promised pay date, and an optional note.
//   2. Signature: the customer checks the total and signs. Save is disabled
//      until there is a signature. Once saved, the utang is locked.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import AppButton from '@/components/AppButton';
import DateField from '@/components/DateField';
import FormField from '@/components/FormField';
import MoneyText from '@/components/MoneyText';
import Screen from '@/components/Screen';
import SignaturePad from '@/components/SignaturePad';
import UtangItemRow from '@/components/UtangItemRow';
import { getCustomer } from '@/db/customers';
import { insertUtang } from '@/db/utang';
import { formatDate, parseISODate, todayISO } from '@/lib/dates';
import { deleteFile, saveSignature } from '@/lib/files';
import { itemsTotalCents, lineTotalCents, parsePesoToCents, parseQuantity } from '@/lib/money';
import { colors, fontSize, radius, spacing } from '@/lib/theme';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import { validateUtangForm, type ItemRowErrors, type ItemRowInput } from '@/lib/validation';

// Each row gets its own id so React keeps the right text in the right row
// when a row in the middle is removed.
type Row = ItemRowInput & { rowId: number };

let nextRowId = 1;
function emptyRow(): Row {
  return { rowId: nextRowId++, itemName: '', quantity: '', unitPrice: '' };
}

export default function NewUtangScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);

  const [customerName, setCustomerName] = useState('');
  const [step, setStep] = useState<'items' | 'sign'>('items');
  const [rows, setRows] = useState<Row[]>(() => [emptyRow()]);
  const [promisedDate, setPromisedDate] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [rowErrors, setRowErrors] = useState<ItemRowErrors[]>([]);
  const [promisedDateError, setPromisedDateError] = useState<string | undefined>(undefined);
  // The checked items (as numbers), ready to save after signing.
  const [items, setItems] = useState<{ itemName: string; quantity: number; unitPriceCents: number }[]>([]);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    getCustomer(db, customerId).then((customer) => setCustomerName(customer?.name ?? ''));
  }, [db, customerId]);

  // Anything typed or chosen yet? Then going back asks before discarding.
  const hasUnsavedChanges =
    promisedDate !== null ||
    note.trim() !== '' ||
    rows.some((row) => row.itemName.trim() || row.quantity.trim() || row.unitPrice.trim());
  const leaveWithoutWarning = useUnsavedChangesWarning(
    hasUnsavedChanges,
    'Discard this utang?',
    'The items and date you entered have not been saved. If you leave now, they will be lost.',
  );

  function updateRow(index: number, field: keyof ItemRowInput, value: string) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index));
    setRowErrors((current) => current.filter((_, i) => i !== index));
  }

  // Grand total of the rows that are filled in correctly so far.
  const runningTotal = rows.reduce((sum, row) => {
    const quantity = parseQuantity(row.quantity);
    const price = parsePesoToCents(row.unitPrice);
    return quantity && price ? sum + lineTotalCents(quantity, price) : sum;
  }, 0);

  // Step 1 -> 2: check everything first; red messages show what to fix.
  function goToSignature() {
    const check = validateUtangForm(rows, promisedDate, todayISO());
    setRowErrors(check.rowErrors);
    setPromisedDateError(check.promisedDateError);
    if (check.items) {
      setItems(check.items);
      setStep('sign');
    }
  }

  // Called by SignaturePad with the signature picture.
  async function saveUtang(signatureDataUrl: string) {
    // 1. Save the signature file FIRST, so the row never points at nothing.
    const signaturePath = await saveSignature(signatureDataUrl, 'utang');
    try {
      // 2. Save the utang and its items (insertUtang also re-checks them).
      await insertUtang(db, {
        customerId,
        date: todayISO(),
        promisedDate: promisedDate!, // checked in goToSignature
        note: note.trim() === '' ? null : note,
        signaturePath,
        items,
      });
    } catch (error) {
      deleteFile(signaturePath); // not saved, so the file isn't needed
      throw error; // SignaturePad shows the message in red
    }
    // 3. Back to the profile, which reloads and shows the new utang.
    //    It's saved now, so no "discard?" warning.
    leaveWithoutWarning();
    router.back();
  }

  if (step === 'sign') {
    return (
      <Screen scroll scrollEnabled={!drawing}>
        <Stack.Screen options={{ title: 'Customer signature' }} />
        {/* A short summary, so the customer knows what they are signing. */}
        <View style={styles.summary}>
          <Text style={styles.summaryText}>{`${customerName} takes on credit:`}</Text>
          {items.map((item, index) => (
            <Text key={index} style={styles.summaryText}>
              {`• ${item.quantity} × ${item.itemName}`}
            </Text>
          ))}
          <MoneyText cents={itemsTotalCents(items)} style={styles.summaryTotal} />
          <Text style={styles.summaryText}>{`Promised to pay by ${formatDate(promisedDate!)}`}</Text>
        </View>

        <SignaturePad saveLabel="Save utang" onSave={saveUtang} onDrawingChange={setDrawing} />
        <AppButton label="Back to items" variant="secondary" onPress={() => setStep('items')} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'New utang' }} />
      {customerName ? <Text style={styles.forWho}>{`For ${customerName}`}</Text> : null}

      {rows.map((row, index) => (
        <UtangItemRow
          key={row.rowId}
          number={index + 1}
          row={row}
          errors={rowErrors[index] ?? {}}
          onChange={(field, value) => updateRow(index, field, value)}
          onRemove={rows.length > 1 ? () => removeRow(index) : undefined}
        />
      ))}
      <AppButton
        label="Add another item"
        variant="secondary"
        onPress={() => setRows((current) => [...current, emptyRow()])}
      />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Grand total</Text>
        <MoneyText cents={runningTotal} style={styles.totalValue} />
      </View>

      <DateField
        label="Promised pay date"
        value={promisedDate}
        onChange={setPromisedDate}
        minimumDate={parseISODate(todayISO())} // today or later only
        error={promisedDateError}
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
  forWho: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  totalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalLabel: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  totalValue: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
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
  summaryTotal: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
});
