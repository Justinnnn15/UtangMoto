// StoreNameSettings.tsx — Settings → Store name: shows it and lets the
// owner change it.

import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { getOwner, updateStoreName } from '@/db/owner';
import { useAuth } from '@/lib/AuthContext';
import { createSingleFlight } from '@/lib/tapGuards';
import { colors } from '@/lib/theme';
import { validateStoreName } from '@/lib/validation';
import AppButton from './AppButton';
import FormField from './FormField';
import StatusText from './StatusText';

export default function StoreNameSettings() {
  const db = useSQLiteContext();
  const { ownerId } = useAuth();
  // null = still loading. The field only appears once the saved name is
  // in it, so a late load can never overwrite what the owner typed.
  const [storeName, setStoreName] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const runOnce = useRef(createSingleFlight()).current;

  // Fill in the current store name when the screen opens.
  useEffect(() => {
    getOwner(db)
      .then((owner) => setStoreName(owner?.store_name ?? ''))
      .catch(() => {
        setStoreName('');
        setError('Could not load the store name.');
      });
  }, [db]);

  async function save() {
    if (storeName === null) {
      return;
    }
    setStatus(null);
    const found = validateStoreName(storeName);
    setError(found);
    if (found || ownerId === null) {
      return;
    }
    setSaving(true);
    try {
      await updateStoreName(db, ownerId, storeName);
      setStatus('Store name saved.');
    } catch {
      setError('Could not save the store name.');
    } finally {
      setSaving(false);
    }
  }

  if (storeName === null) {
    return <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />;
  }

  return (
    <>
      <FormField
        label="Store name"
        value={storeName}
        onChangeText={(text) => {
          setStoreName(text);
          setStatus(null);
        }}
        error={error}
        autoCapitalize="words"
        returnKeyType="done"
        onSubmitEditing={() => runOnce(save)}
      />
      <StatusText text={status} />
      <AppButton
        label={saving ? 'Saving...' : 'Save store name'}
        onPress={() => runOnce(save)}
        disabled={saving}
      />
    </>
  );
}
