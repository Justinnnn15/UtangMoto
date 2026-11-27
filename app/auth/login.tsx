// Log in screen (brief screen 2).
// Wrong credentials show a red error and the owner stays on this screen.
// After a successful log-in, the layout's Stack.Protected rules move the
// owner on to Customers automatically.

import { router, Stack } from 'expo-router';
import { useState } from 'react';

import AppButton from '@/components/AppButton';
import FormField from '@/components/FormField';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { hasNoErrors, validateLogin, type FormErrors, type LoginInput } from '@/lib/validation';

export default function LoginScreen() {
  const { logIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof LoginInput>>({});
  const [checking, setChecking] = useState(false);

  async function handleLogIn() {
    const found = validateLogin({ username, password });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return;
    }

    setChecking(true);
    try {
      const ok = await logIn(username, password);
      if (!ok) {
        // One message for both mistakes, so it doesn't reveal whether the
        // username exists. The password is cleared so it can be retyped.
        setErrors({ password: 'Wrong username or password.' });
        setPassword('');
        setChecking(false);
      }
    } catch {
      setErrors({ password: 'Something went wrong. Please try again.' });
      setChecking(false);
    }
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Log in' }} />

      <FormField
        label="Username"
        value={username}
        onChangeText={setUsername}
        error={errors.username}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        returnKeyType="next"
      />
      <FormField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="done"
        onSubmitEditing={handleLogIn}
      />

      <AppButton
        label={checking ? 'Logging in...' : 'Log in'}
        onPress={handleLogIn}
        disabled={checking}
      />
      {/* There is no "Create account" here on purpose: the app has one
          owner account, made on the very first launch only. */}
      <AppButton
        label="Forgot password?"
        variant="secondary"
        onPress={() => router.push('/auth/forgot-password')}
      />
    </Screen>
  );
}
