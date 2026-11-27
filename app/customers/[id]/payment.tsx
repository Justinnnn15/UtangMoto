// Record payment screen (brief screen 7). Amount, date, note and the
// signature step come in milestone 7.

import { Stack, useLocalSearchParams } from 'expo-router';

import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function RecordPaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Record payment' }} />
      <PlaceholderText>{`Payment for customer #${id} comes in milestone 7.`}</PlaceholderText>
    </Screen>
  );
}
