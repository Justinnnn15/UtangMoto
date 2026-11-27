// Settings screen (brief screen 8): store name, change password, back up
// data, restore from backup, and log out. Each part is its own small
// component in src/components.

import { Stack } from 'expo-router';

import AppButton from '@/components/AppButton';
import BackupSettings from '@/components/BackupSettings';
import ChangePasswordSettings from '@/components/ChangePasswordSettings';
import Screen from '@/components/Screen';
import StoreNameSettings from '@/components/StoreNameSettings';
import { useAuth } from '@/lib/AuthContext';

export default function SettingsScreen() {
  const { logOut } = useAuth();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Settings' }} />
      <StoreNameSettings />
      <ChangePasswordSettings />
      <BackupSettings />

      {/* logOut() forgets the saved session. The layout's Stack.Protected
          rules then close every customer screen and show Log in, so the
          back button can't reopen customer data. */}
      <AppButton label="Log out" variant="secondary" onPress={logOut} />
    </Screen>
  );
}
