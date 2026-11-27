// Screen.tsx — the wrapper every screen uses.
// It keeps content out of the gesture bar and screen edges (safe areas),
// gives every screen the same background and padding, and on scrolling
// screens (forms) moves the content up when the keyboard opens.

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/lib/theme';

type Props = {
  children: ReactNode;
  // Set to true for screens whose content can be taller than the phone,
  // such as forms. Lists use FlatList instead and leave this false.
  scroll?: boolean;
  // Set to false to stop scrolling for a moment, e.g. while the customer
  // is drawing a signature (otherwise the finger scrolls the screen).
  scrollEnabled?: boolean;
};

export default function Screen({ children, scroll = false, scrollEnabled = true }: Props) {
  // KeyboardAvoidingView measures from the top of the screen, but our
  // content starts below the header, so it needs the header's height.
  const headerHeight = useHeaderHeight();

  return (
    // The header at the top already sits below the status bar, so this view
    // only protects the bottom (gesture bar) and the sides (landscape notch).
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      {scroll ? (
        <KeyboardAvoidingView
          style={styles.fill}
          behavior="padding"
          keyboardVerticalOffset={headerHeight}
        >
          <ScrollView
            scrollEnabled={scrollEnabled}
            contentContainerStyle={styles.content}
            // Lets a tap on a button work even while the keyboard is open.
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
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
