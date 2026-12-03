// UtangItemRow.tsx — one item on the New utang form: item name, quantity
// and unit price, with its line total worked out as the owner types.

import { StyleSheet, Text, View } from 'react-native';

import { formatPeso, lineTotalCents, parsePesoToCents, parseQuantity } from '@/lib/money';
import { colors, fontSize, moneyText, RULE_WIDTH, spacing } from '@/lib/theme';
import type { ItemRowErrors, ItemRowInput } from '@/lib/validation';
import AppButton from './AppButton';
import FormField from './FormField';

type Props = {
  number: number; // 1, 2, 3... shown as "Item 1"
  row: ItemRowInput;
  errors: ItemRowErrors;
  onChange: (field: keyof ItemRowInput, value: string) => void;
  onRemove?: () => void; // left out when this is the only row
};

export default function UtangItemRow({ number, row, errors, onChange, onRemove }: Props) {
  // Show the line total only once both numbers make sense.
  const quantity = parseQuantity(row.quantity);
  const price = parsePesoToCents(row.unitPrice);
  const lineTotal =
    quantity !== null && quantity > 0 && price !== null && price > 0
      ? lineTotalCents(quantity, price)
      : null;

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{`Item ${number}`}</Text>
      <FormField
        label="Item name"
        value={row.itemName}
        onChangeText={(text) => onChange('itemName', text)}
        error={errors.itemName}
        autoCapitalize="sentences"
      />
      {/* Quantity and price sit side by side when there's room, and stack
          when the screen is narrow or the font is big (flexWrap). */}
      <View style={styles.numbers}>
        <View style={styles.numberField}>
          <FormField
            label="Quantity"
            value={row.quantity}
            onChangeText={(text) => onChange('quantity', text)}
            error={errors.quantity}
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.numberField}>
          <FormField
            label="Unit price (₱)"
            value={row.unitPrice}
            onChangeText={(text) => onChange('unitPrice', text)}
            error={errors.unitPrice}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
        </View>
      </View>
      <Text style={styles.lineTotal}>
        {lineTotal !== null ? `Line total: ${formatPeso(lineTotal)}` : 'Line total: —'}
      </Text>
      {onRemove ? (
        <AppButton label={`Remove item ${number}`} variant="danger" onPress={onRemove} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // No card: each item is a block on the page, with a ruled line under it.
  card: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: RULE_WIDTH,
    borderBottomColor: colors.rule,
  },
  heading: {
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
  },
  numbers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  numberField: {
    // Each takes half the row; if there isn't room, it wraps to its own line.
    flexGrow: 1,
    flexBasis: '40%',
  },
  lineTotal: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'right',
    ...moneyText,
  },
});
