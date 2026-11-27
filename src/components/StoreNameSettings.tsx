// StoreNameSettings.tsx — Settings → Store name: shows it and lets the
// owner change it.

import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getOwner, updateStoreName } from '@/db/owner';
import { useAuth } from '@/lib/AuthContext';
import { validateStoreName } from '@/lib/validation';
import AppButton from './AppButton';
import FormField from './FormField';
import SettingsSection, { StatusText } from './SettingsSection';

export default function StoreNameSettings() {
  const db = useSQLiteContext();
  const { ownerId } = useAuth();
  const [storeName, setStoreName] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | null>(null);

  // Fill in the current store name when the screen opens.
  useEffect(() => {
    getOwner(db).then((owner) => setStoreName(owner?.store_name ?? ''));
  }, [db]);

  async function save() {
    setStatus(null);
    const found = validateStoreName(storeName);
    setError(found);
    if (found || ownerId === null) {
      return;
    }
    try {
      await updateStoreName(db, ownerId, storeName);
      setStatus('Store name saved.');
    } catch {
      setError('Could not save the store name.');
    }
  }

  return (
    <SettingsSection title="Store">
      <FormField
        label="Store name"
        value={storeName}
        onChangeText={(text) => {
          setStoreName(text);
          setStatus(null);
        }}
        error={error}
        autoCapitalize="words"
      />
      <StatusText text={status} />
      <AppButton label="Save store name" variant="secondary" onPress={save} />
    </SettingsSection>
  );
}
