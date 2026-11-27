// Customer profile screen (brief screen 5).
// The photo, balance and utang/payment log come in milestone 5.

import { router, Stack, useLocalSearchParams } from 'expo-router';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function CustomerProfileScreen() {
  // "id" comes from the [id] part of this file's folder name.
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Customer' }} />
      <PlaceholderText>{`Profile for customer #${id} comes in milestone 5.`}</PlaceholderText>

      <AppButton
        label="New utang"
        onPress={() => router.push({ pathname: '/customers/[id]/utang', params: { id } })}
      />
      <AppButton
        label="Record payment"
        onPress={() => router.push({ pathname: '/customers/[id]/payment', params: { id } })}
      />
      <AppButton
        label="Edit customer"
        variant="secondary"
        onPress={() => router.push({ pathname: '/customers/[id]/edit', params: { id } })}
      />
    </Screen>
  );
}
