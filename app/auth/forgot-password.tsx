// Forgot password screen (opened from Log in). Works with no internet:
// the owner types the recovery code they wrote down at sign-up and a new
// password twice. If the code is right, the password is changed and a NEW
// recovery code is shown, because the old one has now been used up.

import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import AppButton from '@/components/AppButton';
import FormField from '@/components/FormField';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { colors, fontSize } from '@/lib/theme';
import {
  hasNoErrors,
  validateRecoveryReset,
  type FormErrors,
  type RecoveryResetInput,
} from '@/lib/validation';
import { createSingleFlight } from '@/lib/tapGuards';

export default function ForgotPasswordScreen() {
  const { resetPasswordWithCode } = useAuth();
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof RecoveryResetInput>>({});
  const [saving, setSaving] = useState(false);
  // A double tap (or Enter plus a tap) runs this only once at a time.
  const runOnce = useRef(createSingleFlight()).current;

  async function reset() {
    const found = validateRecoveryReset({ recoveryCode, newPassword, confirmPassword });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return;
    }
    setSaving(true);
    try {
      const result = await resetPasswordWithCode(recoveryCode, newPassword);
      if (result === 'ok') {
        // The app moves on to show the new recovery code by itself. The
        // button stays off, so the used-up code can't be sent again.
        return;
      }
      if (result === 'wrong-code') {
        setErrors({ recoveryCode: 'That recovery code is not right. Check it and try again.' });
      } else {
        setErrors({
          recoveryCode:
            'This account has no recovery code yet. After logging in, make one in Settings → Recovery code.',
        });
      }
    } catch {
      setErrors({ recoveryCode: 'Something went wrong. Please try again.' });
    }
    setSaving(false);
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Forgot password' }} />
      <Text style={styles.intro}>
        Enter the recovery code you wrote down when you made your account, then choose a new
        password.
      </Text>
      <FormField
        label="Recovery code"
        value={recoveryCode}
        onChangeText={setRecoveryCode}
        error={errors.recoveryCode}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="XXXX-XXXX"
      />
      <FormField
        label="New password"
        value={newPassword}
        onChangeText={setNewPassword}
        error={errors.newPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <FormField
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={() => runOnce(reset)}
      />
      <AppButton
        label={saving ? 'Checking...' : 'Set new password'}
        onPress={() => runOnce(reset)}
        disabled={saving}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
