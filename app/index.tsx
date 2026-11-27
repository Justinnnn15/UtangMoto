// index.tsx — the first route the app opens. It sends the owner to:
//   Sign up    if no owner account exists yet,
//   Log in     if there is an account but nobody is logged in,
//   Customers  if the owner is logged in.

import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/lib/AuthContext';
import { colors } from '@/lib/theme';

export default function Index() {
  const { loading, ownerExists, ownerId } = useAuth();

  // While the saved login is being checked, show a spinner.
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading" />
      </View>
    );
  }
  if (!ownerExists) {
    return <Redirect href="/auth/sign-up" />;
  }
  if (ownerId === null) {
    return <Redirect href="/auth/login" />;
  }
  return <Redirect href="/customers" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
