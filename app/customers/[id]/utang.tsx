// New utang screen (brief screen 6). Items, totals, promised date and the
// signature step come in milestone 6.

import { Stack, useLocalSearchParams } from 'expo-router';

import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';

export default function NewUtangScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'New utang' }} />
      <PlaceholderText>{`New utang for customer #${id} comes in milestone 6.`}</PlaceholderText>
    </Screen>
  );
}
