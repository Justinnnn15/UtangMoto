// Settings → Change password. The current password must be right; the new one
// follows the same rules as sign-up.

import { Stack } from 'expo-router';

import ChangePasswordSettings from '@/components/ChangePasswordSettings';
import Screen from '@/components/Screen';

export default function ChangePasswordScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Change password' }} />
      <ChangePasswordSettings />
    </Screen>
  );
}
