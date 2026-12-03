// AuthLayout.tsx — the shared look of the Sign up and Log in screens:
//
//   [icon] UtangMoto
//          subtitle
//   ┌ card with the fields ┐
//   [ main button, full width ]
//   secondary links
//
// The icon sits beside the title, left-aligned like a page heading. These
// screens have no header bar, so this view also keeps the content below the
// status bar (top safe area). In landscape the icon is smaller, so the
// fields still fit on the screen.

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
  const iconSize = landscape ? 48 : 64;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>
            <View style={styles.brand}>
              <Image
                source={require('../../assets/logo.png')}
                // logo.png is the icon's rounded tile, corners already see-through.
                style={{ width: iconSize, height: iconSize }}
                accessibilityIgnoresInvertColors
                // The title next to it already says the app's name.
                accessible={false}
              />
              <View style={styles.titles}>
                <Text style={styles.appName} accessibilityRole="header">
                  UtangMoto
                </Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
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
    // flexGrow + justifyContent: the form sits in the middle of a tall
    // screen (no big empty area below it), and still scrolls from the top
    // when it doesn't fit (landscape, big fonts, keyboard open).
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center', // only centers the column on wide tablets
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    gap: spacing.lg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titles: {
    flexShrink: 1, // long text wraps instead of pushing off the screen
    gap: spacing.xs,
  },
  appName: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.box,
    borderWidth: 1,
    borderColor: colors.rule,
  },
  actions: {
    gap: spacing.sm,
  },
});
