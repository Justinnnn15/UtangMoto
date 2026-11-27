// MoneyText.tsx — shows an amount stored in centavos as pesos (₱1,250.00).
// Every screen shows money through this, so the format is always the same.

import { Text, type TextProps } from 'react-native';

import { formatPeso } from '@/lib/money';

type Props = TextProps & {
  cents: number;
};

export default function MoneyText({ cents, ...textProps }: Props) {
  return <Text {...textProps}>{formatPeso(cents)}</Text>;
}
