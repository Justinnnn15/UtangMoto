// Settings → Recovery code: makes a new recovery code (for resetting a
// forgotten password on the Log in screen). Protected by the current
// password. The old code stops working as soon as a new one is made.

import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import AppButton from '@/components/AppButton';
import FormField from '@/components/FormField';
import RecoveryCodeCard from '@/components/RecoveryCodeCard';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { colors, fontSize } from '@/lib/theme';

export default function RecoveryCodeSettingsScreen() {
  const { makeNewRecoveryCode } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function makeCode() {
    if (password === '') {
      setError('Enter your current password.');
      return;
    }
    setWorking(true);
    try {
      const code = await makeNewRecoveryCode(password);
      if (code === null) {
        setError('Wrong password.');
      } else {
        setError(undefined);
        setNewCode(code);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setPassword(''); // never leave a password on screen
      setWorking(false);
    }
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Recovery code' }} />
      {newCode ? (
        <>
          <RecoveryCodeCard code={newCode} />
          <Text style={styles.warning}>Your old recovery code no longer works.</Text>
        </>
      ) : (
        <>
          <Text style={styles.text}>
            The app can't show your current recovery code, because it only keeps a scrambled copy.
            If you lost it, or never made one, make a new one here. The old code will stop working.
          </Text>
          <FormField
            label="Current password"
            value={password}
            onChangeText={setPassword}
            error={error}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            returnKeyType="done"
            onSubmitEditing={makeCode}
          />
          <AppButton
            label={working ? 'Making code...' : 'Show new recovery code'}
            onPress={makeCode}
            disabled={working}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  warning: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.danger,
  },
});
