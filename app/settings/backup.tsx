// Settings → Backup & restore: save all data to one file, or replace all
// data with a backup file.

import { Stack } from 'expo-router';

import BackupSettings from '@/components/BackupSettings';
import Screen from '@/components/Screen';

export default function BackupScreen() {
  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Backup & restore' }} />
      <BackupSettings />
    </Screen>
  );
}
