// customers/_layout.tsx — groups every customer screen into one Stack.
// This lets app/_layout.tsx protect the whole customers/ folder with a
// single entry, so a new screen added here is protected automatically.

import { Stack } from 'expo-router';

import { headerOptions } from '@/lib/theme';

export default function CustomersLayout() {
  return <Stack screenOptions={headerOptions} />;
}
