// RecoveryCodeCard.tsx — shows a recovery code big and clear, with what to
// do with it. Used after sign-up, after a password reset, and in Settings.

import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/lib/theme';

type Props = {
  code: string; // e.g. 'K7QM-3RXP'
};

export default function RecoveryCodeCard({ code }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Your recovery code</Text>
      <Text
        style={styles.code}
        selectable
        // TalkBack reads it one character at a time.
        accessibilityLabel={`Recovery code: ${code.split('').join(' ')}`}
      >
        {code}
      </Text>
      <Text style={styles.text}>
        Write this code on paper and keep it somewhere safe. If you forget your password, you can
        use it on the Log in screen ("Forgot password?") to set a new one.
      </Text>
      <Text style={styles.text}>
        It is shown only now. The app keeps only a scrambled copy, so it can't show it again.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textMuted,
  },
  code: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 4,
    color: colors.text,
    textAlign: 'center',
    fontFamily: 'monospace', // every character the same width: easier to copy
  },
  text: {
    fontSize: fontSize.body,
    color: colors.text,
  },
});
