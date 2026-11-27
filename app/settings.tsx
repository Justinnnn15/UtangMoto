// Settings screen (brief screen 8). Store name, change password and
// backup/restore come in milestone 9.

import { Stack } from 'expo-router';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';

export default function SettingsScreen() {
  const { logOut } = useAuth();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Settings' }} />
      <PlaceholderText>Store name, password and backup options come in milestone 9.</PlaceholderText>

      {/* logOut() forgets the saved session. The layout's Stack.Protected
          rules then close every customer screen and show Log in, so the
          back button can't reopen customer data. */}
      <AppButton label="Log out" variant="secondary" onPress={logOut} />
    </Screen>
  );
}
