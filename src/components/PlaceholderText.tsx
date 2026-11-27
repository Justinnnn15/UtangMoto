// PlaceholderText.tsx — a short note on screens that are not built yet.
// Milestone 1 only creates the navigation skeleton; each later milestone
// replaces these notes with the real screen content.

import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '@/lib/theme';

type Props = {
  children: string;
};

export default function PlaceholderText({ children }: Props) {
  return <Text style={styles.text}>{children}</Text>;
}

const styles = StyleSheet.create({
  text: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
