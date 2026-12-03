// Edit customer screen (brief screen 4, edit mode): change the name,
// address, or add / change / remove the photo.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import CustomerForm, { type CustomerFormValues } from '@/components/CustomerForm';
import EmptyState from '@/components/EmptyState';
import Screen from '@/components/Screen';
import { getCustomer, updateCustomer } from '@/db/customers';
import type { Customer } from '@/db/types';
import { deleteFile, fileUri, savePhoto } from '@/lib/files';
import { colors } from '@/lib/theme';

export default function EditCustomerScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  // undefined = loading, null = not found
  const [customer, setCustomer] = useState<Customer | null | undefined>(undefined);

  useEffect(() => {
    getCustomer(db, Number(id))
      .then(setCustomer)
      .catch(() => setCustomer(null));
  }, [db, id]);

  if (customer === undefined) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Edit customer' }} />
        {/* flex: 1 puts the spinner in the middle of the empty screen */}
        <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} accessibilityLabel="Loading" />
      </Screen>
    );
  }
  if (customer === null) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Edit customer' }} />
        <EmptyState title="Customer not found" />
      </Screen>
    );
  }

  const oldPath = customer.photo_path;
  const oldUri = oldPath ? fileUri(oldPath) : null;

  async function saveChanges(values: CustomerFormValues) {
    // The form gives back the saved photo's URI if the owner didn't touch
    // the photo, a new temporary URI if they picked one, or null if they
    // removed it.
    const photoChanged = values.photoUri !== oldUri;
    let newPath = oldPath;
    if (photoChanged) {
      // Copy a new photo in FIRST, so the row never points at a missing file.
      newPath = values.photoUri ? await savePhoto(values.photoUri) : null;
    }

    try {
      await updateCustomer(db, Number(id), {
        name: values.name,
        address: values.address,
        photoPath: newPath,
      });
    } catch (error) {
      // Not saved: throw away the photo we just copied in, keep the old one.
      if (photoChanged && newPath) {
        deleteFile(newPath);
      }
      throw error; // CustomerForm shows the message in red
    }

    // Saved: the old photo file is no longer used by anything.
    if (photoChanged && oldPath) {
      deleteFile(oldPath);
    }
    router.back(); // back to the profile, which reloads
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Edit customer' }} />
      <CustomerForm
        initialValues={{ name: customer.name, address: customer.address, photoUri: oldUri }}
        submitLabel="Save changes"
        onSave={saveChanges}
      />
    </Screen>
  );
}
