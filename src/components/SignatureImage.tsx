// SignatureImage.tsx — shows a saved signature PNG on a white card, at the
// full width of the screen.

import { Image, StyleSheet, View } from 'react-native';

import { fileUri } from '@/lib/files';
import { colors, radius } from '@/lib/theme';

type Props = {
  path: string; // relative path stored in the database
};

export default function SignatureImage({ path }: Props) {
  return (
    <View style={styles.card}>
      <Image
        source={{ uri: fileUri(path) }}
        style={styles.image}
        resizeMode="contain" // shows the whole signature without stretching it
        accessibilityLabel="Customer signature"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF', // signatures are dark ink, so always white
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 2, // twice as wide as tall, like a signature line
  },
});
