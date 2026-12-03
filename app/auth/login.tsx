// Log in screen (brief screen 2).
// Wrong credentials show a red error and the owner stays on this screen.
// After a successful log-in, the layout's Stack.Protected rules move the
// owner on to Customers automatically.
//
// The app has only one account, so its username is filled in already:
// the owner usually only types the password.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';

import AppButton from '@/components/AppButton';
import AuthLayout from '@/components/AuthLayout';
import FormField from '@/components/FormField';
import { getOwner } from '@/db/owner';
import { useAuth } from '@/lib/AuthContext';
import { hasNoErrors, validateLogin, type FormErrors, type LoginInput } from '@/lib/validation';
import { createSingleFlight } from '@/lib/tapGuards';

export default function LoginScreen() {
  const db = useSQLiteContext();
  const { logIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof LoginInput>>({});
  const [checking, setChecking] = useState(false);
  // A double tap (or Enter plus a tap) runs this only once at a time.
  const runOnce = useRef(createSingleFlight()).current;

  // Fill in the account's username (unless the owner already typed one).
  useEffect(() => {
    getOwner(db)
      .then((owner) => {
        if (owner) {
          setUsername((typed) => typed || owner.username);
        }
      })
      .catch(() => {}); // not filled in: the owner can still type it
  }, [db]);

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
    <AuthLayout
      subtitle="Log in to open your utang list."
      actions={
        <>
          <AppButton
            label={checking ? 'Logging in...' : 'Log in'}
            onPress={() => runOnce(handleLogIn)}
            disabled={checking}
          />
          {/* There is no "Create account" here on purpose: the app has one
              owner account, made on the very first launch only. */}
          <AppButton
            label="Forgot password?"
            variant="link"
            onPress={() => router.push('/auth/forgot-password')}
          />
        </>
      }
    >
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
        onSubmitEditing={() => runOnce(handleLogIn)}
      />
    </AuthLayout>
  );
}
