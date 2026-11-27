// Customers (Home) screen (brief screen 3).
// The real list, search, sort and floating + button come in milestones 4 and 8.

import { router, Stack } from 'expo-router';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function CustomersScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Customers' }} />
      <PlaceholderText>The customer list comes in milestone 4.</PlaceholderText>

      {/* Temporary buttons so every screen can be reached while testing. */}
      <AppButton label="Add customer" onPress={() => router.push('/customers/new')} />
      <AppButton
        label="Open sample profile"
        variant="secondary"
        // Dynamic route: [id] in the file name becomes this "id" value.
        onPress={() => router.push({ pathname: '/customers/[id]', params: { id: '1' } })}
      />
      <AppButton label="Settings" variant="secondary" onPress={() => router.push('/settings')} />
    </Screen>
  );
}
