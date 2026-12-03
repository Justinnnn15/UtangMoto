// Settings screen (brief screen 9): a simple menu. Each item opens its own
// screen, so no screen is long or crowded.

import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import MenuButton from '@/components/MenuButton';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';

export default function SettingsScreen() {
  const { logOut } = useAuth();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Settings' }} />
      {/* One list of ruled lines, like a page in the notebook. */}
      <View>
        <MenuButton label="Store name" onPress={() => router.push('/settings/store-name')} />
        <MenuButton label="Change password" onPress={() => router.push('/settings/password')} />
        <MenuButton
          label="Backup & restore"
          description="Save all data to a file, or bring it back"
          onPress={() => router.push('/settings/backup')}
        />
        <MenuButton
          label="Recovery code"
          description="For resetting a forgotten password"
          onPress={() => router.push('/settings/recovery-code')}
        />

        {/* logOut() forgets the saved session. The layout's Stack.Protected
            rules then close every customer and settings screen and show Log
            in, so the back button can't reopen customer data. */}
        <MenuButton label="Log out" onPress={logOut} showArrow={false} />
      </View>
    </Screen>
  );
}
