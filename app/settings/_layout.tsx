// settings/_layout.tsx — groups every Settings screen into one Stack, so
// app/_layout.tsx can protect the whole settings/ folder with one entry
// (only a logged-in owner can open any of them).

import { Stack } from 'expo-router';

import { headerOptions } from '@/lib/theme';

export default function SettingsLayout() {
  return <Stack screenOptions={headerOptions} />;
}
