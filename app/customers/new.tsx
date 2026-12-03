// Add customer screen (brief screen 4): name, address and an optional photo.

import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import CustomerForm, { type CustomerFormValues } from '@/components/CustomerForm';
import Screen from '@/components/Screen';
import { insertCustomer } from '@/db/customers';
import { markJustAdded } from '@/lib/customerListState';
import { deleteFile, savePhoto } from '@/lib/files';

export default function NewCustomerScreen() {
  const db = useSQLiteContext();

  async function saveCustomer(values: CustomerFormValues) {
    // 1. Copy the photo into the app folder FIRST, so the database never
    //    points at a file that doesn't exist.
    const photoPath = values.photoUri ? await savePhoto(values.photoUri) : null;

    let newId: number;
    try {
      // 2. Save the customer row with the photo's relative path.
      newId = await insertCustomer(db, { name: values.name, address: values.address, photoPath });
    } catch (error) {
      // The row wasn't saved, so the copied photo isn't needed.
      if (photoPath) {
        deleteFile(photoPath);
      }
      throw error; // CustomerForm shows the message in red
    }

    // 3. Back to Customers, which reloads, scrolls to the new card and
    //    highlights it (see customerListState.ts).
    markJustAdded(newId);
    router.back();
  }

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Add customer' }} />
      <CustomerForm submitLabel="Save customer" onSave={saveCustomer} />
    </Screen>
  );
}
