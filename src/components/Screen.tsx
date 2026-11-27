// Screen.tsx — the wrapper every screen uses.
// It keeps content out of the gesture bar and screen edges (safe areas)
// and gives every screen the same background and padding.

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/lib/theme';

type Props = {
  children: ReactNode;
  // Set to true for screens whose content can be taller than the phone,
  // such as forms. Lists use FlatList instead and leave this false.
  scroll?: boolean;
};

export default function Screen({ children, scroll = false }: Props) {
  return (
    // The header at the top already sits below the status bar, so this view
    // only protects the bottom (gesture bar) and the sides (landscape notch).
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
});
