// Edit customer screen (brief screen 4, edit mode). Built in milestone 4.

import { Stack, useLocalSearchParams } from 'expo-router';

import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function EditCustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Edit customer' }} />
      <PlaceholderText>{`Editing customer #${id} comes in milestone 4.`}</PlaceholderText>
    </Screen>
  );
}
