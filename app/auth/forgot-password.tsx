// Forgot password screen (opened from Log in). Works with no internet.
// The owner types a new password twice and proves it's them in one of
// two ways:
//   1. Phone lock (the main way): the phone's own fingerprint / face /
//      PIN / pattern. Shown only when the phone has a screen lock.
//   2. Recovery code: the code they saved when making the account.
// Either way, a NEW recovery code is made and shown next (the old one
// may have been lost, or is now used up).

import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import AppButton from '@/components/AppButton';
import FormField from '@/components/FormField';
import Screen from '@/components/Screen';
import StatusText from '@/components/StatusText';
import { useAuth } from '@/lib/AuthContext';
import { phoneHasLock } from '@/lib/phoneLock';
import { createSingleFlight } from '@/lib/tapGuards';
import { colors, fontSize } from '@/lib/theme';
import {
  hasNoErrors,
  validateNewPassword,
  validateRecoveryReset,
  type FormErrors,
  type RecoveryResetInput,
} from '@/lib/validation';

export default function ForgotPasswordScreen() {
  const { resetPasswordWithCode, resetPasswordWithPhoneLock } = useAuth();
  // null = still checking whether this phone has a screen lock.
  const [hasLock, setHasLock] = useState<boolean | null>(null);
  const [useCode, setUseCode] = useState(false); // true = recovery code way
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof RecoveryResetInput>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // A double tap (or Enter plus a tap) runs this only once at a time.
  const runOnce = useRef(createSingleFlight()).current;

  useEffect(() => {
    phoneHasLock().then(setHasLock);
  }, []);

  // No screen lock on this phone: the recovery code is the only way.
  const codeWay = useCode || hasLock === false;

  async function resetWithPhoneLock() {
    setMessage(null);
    const found = validateNewPassword({ newPassword, confirmPassword });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return;
    }
    setSaving(true);
    try {
      const result = await resetPasswordWithPhoneLock(newPassword);
      if (result === 'ok') {
        return; // the app moves on to the new recovery code by itself
      }
      if (result === 'no-lock') {
        setUseCode(true);
        setMessage("This phone's lock can't be used. Use your recovery code instead.");
      } else {
        setMessage('The phone was not unlocked. Try again.');
      }
    } catch {
      setMessage('Something went wrong. Please try again.');
    }
    setSaving(false);
  }

  async function resetWithCode() {
    setMessage(null);
    const found = validateRecoveryReset({ recoveryCode, newPassword, confirmPassword });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return;
    }
    setSaving(true);
    try {
      const result = await resetPasswordWithCode(recoveryCode, newPassword);
      if (result === 'ok') {
        // The button stays off, so the used-up code can't be sent again.
        return;
      }
      if (result === 'wrong-code') {
        setErrors({ recoveryCode: 'That recovery code is not right. Check it and try again.' });
      } else {
        setErrors({ recoveryCode: 'This account has no recovery code. Use the phone lock instead.' });
      }
    } catch {
      setErrors({ recoveryCode: 'Something went wrong. Please try again.' });
    }
    setSaving(false);
  }

  const reset = codeWay ? resetWithCode : resetWithPhoneLock;

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Forgot password' }} />
      <Text style={styles.intro}>
        {codeWay
          ? 'Enter your recovery code and a new password.'
          : 'Choose a new password, then unlock with your phone lock (fingerprint or PIN).'}
      </Text>

      {codeWay ? (
        <FormField
          label="Recovery code"
          value={recoveryCode}
          onChangeText={setRecoveryCode}
          error={errors.recoveryCode}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="XXXX-XXXX"
        />
      ) : null}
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

      <StatusText text={message} error />
      <AppButton
        label={saving ? 'Checking...' : codeWay ? 'Set new password' : 'Unlock with phone lock'}
        onPress={() => runOnce(reset)}
        disabled={saving || hasLock === null}
      />
      {/* Switch between the two ways (only when the phone has a lock). */}
      {hasLock ? (
        <AppButton
          label={codeWay ? 'Use phone lock instead' : 'Use recovery code instead'}
          variant="link"
          onPress={() => {
            setUseCode(!codeWay);
            setErrors({});
            setMessage(null);
          }}
          disabled={saving}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
