// index.tsx — the first route the app opens. It sends the owner to the
// right screen (rules in src/lib/authRoutes.ts):
//   Sign up        only on the very first launch (no account yet),
//   Recovery code  right after sign-up or a password reset,
//   Log in         there is an account but nobody is logged in,
//   Customers      the owner is logged in.

import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/lib/AuthContext';
import { startScreen } from '@/lib/authRoutes';
import { colors } from '@/lib/theme';

export default function Index() {
  const { loading, ownerExists, ownerId, pendingRecoveryCode } = useAuth();
  const target = startScreen({
    loading,
    ownerExists,
    loggedIn: ownerId !== null,
    showingRecoveryCode: pendingRecoveryCode !== null,
  });

  // While the saved login is being checked, show a spinner.
  if (target === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading" />
      </View>
    );
  }
  return <Redirect href={target} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
