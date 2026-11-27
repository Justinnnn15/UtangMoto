// Sign up screen (brief screen 1). The form is built in milestone 3.

import { Stack } from 'expo-router';

import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function SignUpScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Sign up' }} />
      <PlaceholderText>
        Store name, username, password and confirm password come in milestone 3.
      </PlaceholderText>
    </Screen>
  );
}
