// Settings screen (brief screen 8). Store name, change password and
// backup/restore come in milestone 9.

import { router, Stack } from 'expo-router';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function SettingsScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Settings' }} />
      <PlaceholderText>Store name, password and backup options come in milestone 9.</PlaceholderText>

      <AppButton label="Log out" variant="secondary" onPress={logOut} />
    </Screen>
  );
}

// For now Log out only goes back to Log in. Clearing the saved session is
// added in milestone 3.
function logOut() {
  // First close every screen above the first one (Customers), then swap
  // Customers for Log in. The back button then can't reopen customer data.
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace('/auth/login');
}
