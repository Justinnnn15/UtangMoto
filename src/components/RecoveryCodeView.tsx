// RecoveryCodeView.tsx — the one recovery code screen layout, used:
//   - right after Sign up,
//   - after resetting a forgotten password (the old code is used up),
//   - in Settings → Recovery code, after making a new code.
//
// It shows the code big, in two groups (K7QM - 3RXP), with Copy and Share
// buttons, says what the code is for, and keeps Continue turned off until
// the owner ticks "I have written down or saved my recovery code".
//
// Going back without pressing Continue (phone back button, back swipe or
// the header arrow) asks "You haven't saved your new code. Leave anyway?",
// because the code can't be shown again.
//
// Privacy: the app itself never stores the plain code (only its hash).
// Copy and Share only happen when the owner taps them, so the owner decides
// where the code goes (for example a message to themselves).

import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import {
  RECOVERY_LEAVE_WARNING,
  recoveryCodeForCopy,
  recoveryCodeShareMessage,
  recoveryCodeSpoken,
  splitRecoveryCode,
} from '@/lib/recoveryCodeText';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';
import AppButton from './AppButton';
import StatusText from './StatusText';

type Props = {
  code: string; // e.g. 'K7QM-3RXP'
  onContinue: () => void;
  note?: string; // an extra line, e.g. 'Your old recovery code no longer works.'
};

export default function RecoveryCodeView({ code, onContinue, note }: Props) {
  const [savedIt, setSavedIt] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [firstHalf, secondHalf] = splitRecoveryCode(code);
  const leaveWithoutWarning = useUnsavedChangesWarning(
    true,
    RECOVERY_LEAVE_WARNING.title,
    RECOVERY_LEAVE_WARNING.message,
    RECOVERY_LEAVE_WARNING.buttons,
  );

  // Continue is the planned way out, so it switches the warning off first.
  function handleContinue() {
    leaveWithoutWarning();
    onContinue();
  }

  async function copy() {
    try {
      await Clipboard.setStringAsync(recoveryCodeForCopy(code));
      setStatus({ text: 'Copied. Paste it somewhere safe.', error: false });
    } catch {
      setStatus({ text: 'Could not copy. Please write it down instead.', error: true });
    }
  }

  async function share() {
    try {
      // Opens Android's share menu (Messenger, Gmail, Notes, ...).
      await Share.share({ message: recoveryCodeShareMessage(code) });
    } catch {
      setStatus({ text: 'Could not open the share menu. Please write it down instead.', error: true });
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Your recovery code</Text>
        {/* The two groups wrap onto two lines when the font is very big,
            instead of running off the screen. */}
        <View
          style={styles.codeRow}
          accessible
          accessibilityLabel={`Recovery code: ${recoveryCodeSpoken(code)}`}
        >
          <Text style={styles.code} selectable>
            {firstHalf}
          </Text>
          <Text style={styles.dash}>-</Text>
          <Text style={styles.code} selectable>
            {secondHalf}
          </Text>
        </View>

        <View style={styles.buttons}>
          <View style={styles.button}>
            <AppButton label="Copy" variant="secondary" onPress={copy} />
          </View>
          <View style={styles.button}>
            <AppButton label="Share" variant="secondary" onPress={share} />
          </View>
        </View>
        <StatusText text={status?.text ?? null} error={status?.error} />
      </View>

      <Text style={styles.text}>
        If you forget your password, this code lets you set a new one. Keep it somewhere safe.
      </Text>
      {note ? <Text style={styles.note}>{note}</Text> : null}

      {/* A simple checkbox: Continue stays off until it is ticked. */}
      <Pressable
        onPress={() => setSavedIt((value) => !value)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: savedIt }}
        accessibilityLabel="I have written down or saved my recovery code"
        style={styles.checkRow}
      >
        <View style={[styles.box, savedIt && styles.boxChecked]}>
          {savedIt ? <Text style={styles.tick}>✓</Text> : null}
        </View>
        <Text style={styles.checkLabel}>I have written down or saved my recovery code</Text>
      </Pressable>

      <AppButton label="Continue" onPress={handleContinue} disabled={!savedIt} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.box,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  codeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: spacing.md,
  },
  code: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: 6,
    color: colors.text,
    fontFamily: 'monospace', // every character the same width: easy to read
  },
  dash: {
    fontSize: 32,
    color: colors.textMuted,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap', // stack the two buttons when they don't fit side by side
    gap: spacing.sm,
  },
  button: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  text: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  note: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.danger,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.box,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  boxChecked: {
    backgroundColor: colors.primary,
  },
  tick: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  checkLabel: {
    flex: 1, // wraps instead of running off the screen with big fonts
    fontSize: fontSize.body,
    color: colors.text,
  },
});
