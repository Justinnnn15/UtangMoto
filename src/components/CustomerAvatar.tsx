// CustomerAvatar.tsx — a round customer photo, or the customer's initials
// in a plain paper-colored circle when there is no photo.

import { Image, StyleSheet, Text, View } from 'react-native';

import { getInitials } from '@/lib/names';
import { colors } from '@/lib/theme';

type Props = {
  name: string;
  photoUri: string | null; // a full URI (use fileUri() for saved photos)
  size?: number;
};

export default function CustomerAvatar({ name, photoUri, size = 56 }: Props) {
  // Width, height and roundness all come from one size number.
  const circle = { width: size, height: size, borderRadius: size / 2 };

  if (photoUri) {
    return <Image source={{ uri: photoUri }} style={[styles.photo, circle]} />;
  }
  return (
    <View style={[styles.initialsCircle, circle]}>
      <Text
        style={[styles.initials, { fontSize: size * 0.38 }]}
        // Still grows with the phone's font size, but only up to 1.5x, so
        // the letters stay inside the circle.
        maxFontSizeMultiplier={1.5}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    backgroundColor: colors.border,
  },
  initialsCircle: {
    backgroundColor: colors.tagBackground, // quiet, so the list isn't full of green dots
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.text,
    fontWeight: '700',
  },
});
