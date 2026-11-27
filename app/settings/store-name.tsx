// Settings → Store name: change the name of the store.

import { Stack } from 'expo-router';

import StoreNameSettings from '@/components/StoreNameSettings';
import Screen from '@/components/Screen';

export default function StoreNameScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Store name' }} />
      <StoreNameSettings />
    </Screen>
  );
}
