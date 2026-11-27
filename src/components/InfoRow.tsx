// InfoRow.tsx — a small grey label with its value under it, e.g.
//   Promised pay date
//   Dec 15, 2026

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from '@/lib/theme';

type Props = {
  label: string;
  children: ReactNode; // the value: text, or a MoneyText
};

export default function InfoRow({ label, children }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {typeof children === 'string' ? <Text style={styles.value}>{children}</Text> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 2,
  },
  label: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  value: {
    fontSize: fontSize.body,
    color: colors.text,
  },
});
