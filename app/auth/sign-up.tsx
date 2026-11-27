// Sign up screen (brief screen 1). Shown ONLY on the very first launch,
// while no owner account exists; never again after that.
// After a successful sign-up the layout's Stack.Protected rules move the
// owner on to their recovery code, and then to Customers.

import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import AppButton from '@/components/AppButton';
import FormField from '@/components/FormField';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { colors, fontSize } from '@/lib/theme';
import { hasNoErrors, validateSignUp, type FormErrors, type SignUpInput } from '@/lib/validation';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [storeName, setStoreName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof SignUpInput>>({});
  const [saving, setSaving] = useState(false);

  async function handleSignUp() {
    const found = validateSignUp({ storeName, username, password, confirmPassword });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return; // red messages are now shown under the fields
    }

    setSaving(true);
    try {
      await signUp({ storeName, username, password });
      // No navigation needed here: see the comment at the top of the file.
    } catch (error) {
      // insertOwner's messages are about the username or the account.
      setErrors({ username: error instanceof Error ? error.message : 'Could not create the account.' });
      setSaving(false);
    }
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Sign up' }} />
      <Text style={styles.intro}>Create the store owner account. You will use it to log in.</Text>

      <FormField
        label="Store name"
        value={storeName}
        onChangeText={setStoreName}
        error={errors.storeName}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <FormField
        label="Username"
        value={username}
        onChangeText={setUsername}
        error={errors.username}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        returnKeyType="next"
      />
      <FormField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="next"
      />
      <FormField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={handleSignUp}
      />

      <AppButton
        label={saving ? 'Creating account...' : 'Create account'}
        onPress={handleSignUp}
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
