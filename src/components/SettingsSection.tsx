// SettingsSection.tsx — a white card with a heading, used to group each
// part of the Settings screen. Also exports StatusText for the small
// "Saved." / error line under a section's button.

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/lib/theme';

type Props = {
  title: string;
  children: ReactNode;
};

export default function SettingsSection({ title, children }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

// A one-line result message: green for success, red for an error.
export function StatusText({ text, error = false }: { text: string | null; error?: boolean }) {
  if (!text) {
    return null;
  }
  return (
    <Text style={[styles.status, error && styles.statusError]} accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
  status: {
    fontSize: fontSize.body,
    color: colors.primary,
  },
  statusError: {
    color: colors.danger,
  },
});
