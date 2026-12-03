// CustomerForm.tsx — the name, address and photo fields for a customer.
// Used by Add customer now, and by Edit customer in a later milestone.
// The form checks the fields; the screen decides what Save does.

import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '@/lib/theme';
import {
  hasNoErrors,
  validateCustomer,
  type CustomerFormInput,
  type FormErrors,
} from '@/lib/validation';
import { createSingleFlight } from '@/lib/tapGuards';
import AppButton from './AppButton';
import FormField from './FormField';
import PhotoPicker from './PhotoPicker';

export type CustomerFormValues = {
  name: string;
  address: string;
  photoUri: string | null; // full URI of the chosen photo, or null
};

type Props = {
  initialValues?: CustomerFormValues;
  submitLabel: string;
  // Saves the customer. If it throws, its message is shown in red.
  onSave: (values: CustomerFormValues) => Promise<void>;
};

const EMPTY: CustomerFormValues = { name: '', address: '', photoUri: null };

export default function CustomerForm({ initialValues = EMPTY, submitLabel, onSave }: Props) {
  const [name, setName] = useState(initialValues.name);
  const [address, setAddress] = useState(initialValues.address);
  const [photoUri, setPhotoUri] = useState(initialValues.photoUri);
  const [errors, setErrors] = useState<FormErrors<keyof CustomerFormInput>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // A double tap (or Enter plus a tap) runs this only once at a time.
  const runOnce = useRef(createSingleFlight()).current;

  async function handleSave() {
    const found = validateCustomer({ name, address });
    setErrors(found);
    setSaveError(null);
    if (!hasNoErrors(found)) {
      return;
    }

    setSaving(true);
    try {
      await onSave({ name, address, photoUri });
      // On success the screen closes itself, so there's nothing to reset.
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save the customer.');
      setSaving(false);
    }
  }

  return (
    <>
      <FormField
        label="Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <FormField
        label="Address"
        value={address}
        onChangeText={setAddress}
        error={errors.address}
        autoCapitalize="words"
        // The address can be long, so the box grows to show all of it.
        multiline
      />
      <PhotoPicker name={name} photoUri={photoUri} onChange={setPhotoUri} />

      {saveError ? (
        <Text style={styles.saveError} accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}
      <AppButton label={saving ? 'Saving...' : submitLabel} onPress={() => runOnce(handleSave)} disabled={saving} />
    </>
  );
}

const styles = StyleSheet.create({
  saveError: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
});
