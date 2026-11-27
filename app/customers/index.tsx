// Customers (Home) screen (brief screen 3).
// The real list, search, sort and floating + button come in milestones 4 and 8.

import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import AppButton from '@/components/AppButton';
import PlaceholderText from '@/components/PlaceholderText';
import Screen from '@/components/Screen';
import { insertCustomer, listCustomerSummaries } from '@/db/customers';
import { getSchemaVersion } from '@/db/migrate';

export default function CustomersScreen() {
  const db = useSQLiteContext();

  // TEMPORARY (milestone 2): a quick database check to confirm on the phone
  // that the tables exist and data stays saved after closing the app.
  // Milestone 4 replaces this with the real customer list.
  const [dbStatus, setDbStatus] = useState('Checking database...');

  async function refreshDbStatus() {
    try {
      const version = await getSchemaVersion(db);
      const customers = await listCustomerSummaries(db);
      setDbStatus(`Database ready (version ${version}). Customers saved: ${customers.length}.`);
    } catch (error) {
      setDbStatus(`Database error: ${String(error)}`);
    }
  }

  async function addTestCustomer() {
    // Made-up test data only (privacy rule in CLAUDE.md).
    await insertCustomer(db, { name: 'Test Customer', address: 'Test Street', photoPath: null });
    await refreshDbStatus();
  }

  useEffect(() => {
    refreshDbStatus();
    // The empty list [] means: run once, when the screen opens.
  }, []);

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Customers' }} />
      <PlaceholderText>The customer list comes in milestone 4.</PlaceholderText>
      <PlaceholderText>{dbStatus}</PlaceholderText>
      <AppButton label="Add test customer" variant="secondary" onPress={addTestCustomer} />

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
