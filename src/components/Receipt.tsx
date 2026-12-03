// Receipt.tsx — pieces for showing an utang or a payment like a small
// paper receipt from the store:
//
//   UTANG                       Nov 27, 2026
//   Rice 1kg                        ₱111.00
//     2 × ₱55.50
//   - - - - - - - - - - - - - - - - - - - - -   (DashedRule)
//   Total                           ₱111.00
//
// <Receipt> is the paper, <ReceiptLine> is one line (text on the left,
// amount on the right), <DashedRule> is the tear-off style divider.

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, moneyText, radius, spacing } from '@/lib/theme';

export function Receipt({ children }: { children: ReactNode }) {
  return <View style={styles.paper}>{children}</View>;
}

// The heading line: e.g. "UTANG" on the left and the date on the right.
export function ReceiptHeading({ title, right }: { title: string; right?: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      {right ? <Text style={styles.headingRight}>{right}</Text> : null}
    </View>
  );
}

type LineProps = {
  label: string;
  value?: string; // the amount (or a date) on the right
  detail?: string; // a small grey line under the label, e.g. "2 × ₱55.50"
  big?: boolean; // the total line: bigger and bold
};

export function ReceiptLine({ label, value, detail, big = false }: LineProps) {
  return (
    // flexWrap: with a very big font the value moves under the label
    // instead of being cut off.
    <View style={styles.line} accessible accessibilityLabel={[label, detail, value].filter(Boolean).join(', ')}>
      <View style={styles.labelColumn}>
        <Text style={[styles.label, big && styles.bigText]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={[styles.value, big && styles.bigText, big && styles.bigValue]}>{value}</Text> : null}
    </View>
  );
}

// A dashed line. Android can't draw a dashed border on only one side, so
// we draw a dashed box 2 dp tall and show only its top edge (overflow
// hidden on a 1 dp tall wrapper).
export function DashedRule() {
  return (
    <View style={styles.dashWrapper} importantForAccessibility="no">
      <View style={styles.dashBox} />
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.rule,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    columnGap: spacing.md,
  },
  heading: {
    fontSize: fontSize.body,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.text,
  },
  headingRight: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginLeft: 'auto',
    ...moneyText,
  },
  labelColumn: {
    flexShrink: 1,
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  detail: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    ...moneyText,
  },
  value: {
    fontSize: fontSize.body,
    color: colors.text,
    marginLeft: 'auto', // stays on the right, even after wrapping
    ...moneyText,
  },
  bigText: {
    fontSize: fontSize.title,
    fontWeight: '700',
  },
  bigValue: {
    fontSize: fontSize.heading,
  },
  dashWrapper: {
    height: 1,
    overflow: 'hidden',
  },
  dashBox: {
    height: 2,
    borderWidth: 1,
    borderColor: colors.textMuted,
    borderStyle: 'dashed',
  },
});
