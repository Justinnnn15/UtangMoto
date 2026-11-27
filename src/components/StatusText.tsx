// StatusText.tsx — a one-line result message under a button:
// green for success ("Saved."), red for an error.

import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '@/lib/theme';

type Props = {
  text: string | null; // nothing is shown when null
  error?: boolean;
};

export default function StatusText({ text, error = false }: Props) {
  if (!text) {
    return null;
  }
  return (
    <Text style={[styles.status, error && styles.error]} accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  status: {
    fontSize: fontSize.body,
    color: colors.primary,
  },
  error: {
    color: colors.danger,
  },
});
