// Add customer screen (brief screen 4). The form is built in milestone 4.

import { Stack } from 'expo-router';

import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function NewCustomerScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Add customer' }} />
      <PlaceholderText>Name, address and photo fields come in milestone 4.</PlaceholderText>
    </Screen>
  );
}
