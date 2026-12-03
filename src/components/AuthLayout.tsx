// AuthLayout.tsx — the shared look of the Sign up and Log in screens:
//
//   [app icon]
//   UtangMoto
//   subtitle
//   ┌ card with the fields ┐
//   [ main button, full width ]
//   secondary links
//
// These screens have no header bar, so this view also keeps the content
// below the status bar (top safe area). In landscape the icon gets smaller
// and sits beside the title, so the fields still fit on the screen.

import type { ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing } from '@/lib/theme';

type Props = {
  subtitle: string; // e.g. 'Welcome back'
  children: ReactNode; // the form fields, shown inside the card
  actions: ReactNode; // the main button and links, under the card
};

// Content never gets wider than this on tablets, so the fields don't
// stretch across the whole screen. On phones it is simply 100% wide.
const MAX_CONTENT_WIDTH = 520;

export default function AuthLayout({ subtitle, children, actions }: Props) {
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const iconSize = landscape ? 56 : 96;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>
            <View style={[styles.brand, landscape && styles.brandRow]}>
              <Image
                source={require('../../assets/logo.png')}
                style={{ width: iconSize, height: iconSize, borderRadius: iconSize * 0.22 }}
                accessibilityIgnoresInvertColors
                // The title next to it already says the app's name.
                accessible={false}
              />
              <View style={[styles.titles, landscape && styles.titlesRow]}>
                <Text style={styles.appName} accessibilityRole="header">
                  UtangMoto
                </Text>
                <Text style={[styles.subtitle, landscape && styles.subtitleRow]}>{subtitle}</Text>
              </View>
            </View>

            <View style={styles.card}>{children}</View>

            <View style={styles.actions}>{actions}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: {
    // flexGrow + center: the form sits in the middle of a tall screen,
    // and still scrolls from the top when it doesn't fit.
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    gap: spacing.lg,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  titles: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  titlesRow: {
    alignItems: 'flex-start',
    flexShrink: 1, // lets long text wrap instead of pushing off the screen
  },
  appName: {
    fontSize: fontSize.heading + 4,
    fontWeight: '700',
    color: colors.primary,
  },
  subtitle: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  subtitleRow: {
    textAlign: 'left',
  },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actions: {
    gap: spacing.sm,
  },
});
