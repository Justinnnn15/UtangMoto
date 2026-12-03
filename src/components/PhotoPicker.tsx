// PhotoPicker.tsx — the optional customer photo on the customer form:
// a preview, plus Take photo / Choose from gallery / Remove photo buttons.
//
// It only hands back the picked image's temporary URI. The screen copies
// the image into the app folder when the owner presses Save (see
// savePhoto in src/lib/files.ts), so cancelled forms leave no files behind.

import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from '@/lib/theme';
import AppButton from './AppButton';
import CustomerAvatar from './CustomerAvatar';

type Props = {
  name: string; // for the initials shown when there is no photo
  photoUri: string | null; // full URI of the photo to show, or null
  onChange: (photoUri: string | null) => void;
};

// Square crop, and medium quality so photos (and backups) stay small.
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.5,
};

export default function PhotoPicker({ name, photoUri, onChange }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [cameraBlocked, setCameraBlocked] = useState(false);

  async function takePhoto() {
    setMessage(null);
    try {
      // The camera needs the owner's permission. We ask only when they tap.
      // (Inside try: asking can itself fail on some phones.)
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setCameraBlocked(true);
        setMessage(
          'Camera permission is off. Turn it on in the phone settings, or choose a photo from the gallery.',
        );
        return;
      }
      setCameraBlocked(false);
      const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
      // "canceled" means the owner closed the camera without a photo.
      if (!result.canceled) {
        onChange(result.assets[0].uri);
      }
    } catch {
      setMessage('Could not open the camera.');
    }
  }

  async function chooseFromGallery() {
    setMessage(null);
    // Android's photo picker needs no permission.
    try {
      const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      if (!result.canceled) {
        onChange(result.assets[0].uri);
      }
    } catch {
      setMessage('Could not open the gallery.');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Photo (optional)</Text>
      <View style={styles.preview}>
        <CustomerAvatar name={name} photoUri={photoUri} size={112} />
      </View>

      <AppButton label="Take photo" variant="secondary" onPress={takePhoto} />
      <AppButton label="Choose from gallery" variant="secondary" onPress={chooseFromGallery} />
      {photoUri ? (
        <AppButton label="Remove photo" variant="secondary" onPress={() => onChange(null)} />
      ) : null}

      {message ? (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
      {cameraBlocked ? (
        <AppButton
          label="Open phone settings"
          variant="secondary"
          onPress={() => Linking.openSettings()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  preview: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  message: {
    fontSize: fontSize.small,
    color: colors.danger,
  },
});
