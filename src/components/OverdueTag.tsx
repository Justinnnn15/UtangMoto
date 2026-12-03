// OverdueTag.tsx — the small red "Overdue" label. The word is shown, not
// only the red color, so it is clear even to people who can't tell colors
// apart. Used on customer cards and the customer profile.

import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/lib/theme';

export default function OverdueTag() {
  return (
    <View style={styles.tag}>
      <Text style={styles.text}>Overdue</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start', // only as wide as the word
    paddingHorizontal: spacing.sm,
    paddingVertical: 0,
    borderRadius: radius.box,
    backgroundColor: colors.danger,
  },
  text: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.onDanger, // white on red: about 5.6:1 contrast
  },
});
