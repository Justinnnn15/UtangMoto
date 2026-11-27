// PasswordConfirmModal.tsx — a pop-up that asks for the owner's password
// before a risky action. It explains what will happen, and only calls
// onConfirmed() after the right password is typed. Cancel (or the Android
// back button) closes it without doing anything.
// Used by Delete customer now, and by corrections in milestone 7.

import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/AuthContext';
import { colors, fontSize, radius, spacing } from '@/lib/theme';
import AppButton from './AppButton';
import FormField from './FormField';

type Props = {
  visible: boolean;
  title: string;
  message: string; // what will happen, in plain words
  confirmLabel: string; // e.g. 'Delete customer'
  danger?: boolean; // red confirm button for destructive actions
  onCancel: () => void;
  onConfirmed: () => void; // runs only after the password is correct
};

export default function PasswordConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  danger = false,
  onCancel,
  onConfirmed,
}: Props) {
  const { verifyPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [checking, setChecking] = useState(false);

  // Start empty every time the pop-up opens.
  useEffect(() => {
    if (visible) {
      setPassword('');
      setError(undefined);
      setChecking(false);
    }
  }, [visible]);

  async function handleConfirm() {
    if (password === '') {
      setError('Enter your password.');
      return;
    }
    setChecking(true);
    const ok = await verifyPassword(password).catch(() => false);
    setChecking(false);
    if (!ok) {
      setError('Wrong password.');
      setPassword('');
      return;
    }
    onConfirmed();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel} // Android back button
      statusBarTranslucent
    >
      {/* Dark see-through background behind the card. */}
      <KeyboardAvoidingView style={styles.backdrop} behavior="padding">
        <View style={styles.card}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.message}>{message}</Text>
            <FormField
              label="Owner password"
              value={password}
              onChangeText={setPassword}
              error={error}
              secureTextEntry
              autoCapitalize="none"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleConfirm}
            />
            <AppButton
              label={checking ? 'Checking...' : confirmLabel}
              variant={danger ? 'danger' : 'primary'}
              onPress={handleConfirm}
              disabled={checking}
            />
            <AppButton label="Cancel" variant="secondary" onPress={onCancel} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    // Never taller than the screen; the content scrolls with big fonts.
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
  message: {
    fontSize: fontSize.body,
    color: colors.text,
  },
});
