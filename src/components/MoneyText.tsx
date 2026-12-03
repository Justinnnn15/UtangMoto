// MoneyText.tsx — shows an amount stored in centavos as pesos (₱1,250.00).
// Every screen shows money through this, so the format is always the same.
// Digits are "tabular" (all the same width), so amounts line up in columns.

import { Text, type TextProps } from 'react-native';

import { formatPeso } from '@/lib/money';
import { moneyText } from '@/lib/theme';

type Props = TextProps & {
  cents: number;
};

export default function MoneyText({ cents, style, ...textProps }: Props) {
  return (
    <Text style={[moneyText, style]} {...textProps}>
      {formatPeso(cents)}
    </Text>
  );
}
