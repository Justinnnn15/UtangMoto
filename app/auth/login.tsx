// Log in screen (brief screen 2). The form is built in milestone 3.

import { router, Stack } from 'expo-router';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function LoginScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Log in' }} />
      <PlaceholderText>Username and password fields come in milestone 3.</PlaceholderText>

      {/* Temporary buttons so every screen can be reached while testing.
          "replace" stops the back button from returning to Log in. */}
      <AppButton label="Continue to Customers" onPress={() => router.replace('/customers')} />
      <AppButton
        label="Go to Sign up"
        variant="secondary"
        onPress={() => router.push('/auth/sign-up')}
      />
    </Screen>
  );
}
