// _layout.tsx — the root of the app. Every screen is shown inside this.
// It sets up safe areas, opens the database, tracks the login, and decides
// which screens are allowed to open.

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrate } from '@/db/migrate';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { headerOptions } from '@/lib/theme';

export default function RootLayout() {
  return (
    // SafeAreaProvider measures the notch, status bar and gesture bar so
    // the Screen component can keep content away from them.
    <SafeAreaProvider>
      {/* SQLiteProvider opens utangmoto.db once for the whole app and runs
          migrate() before any screen shows. Screens get the database with
          useSQLiteContext(). */}
      <SQLiteProvider databaseName="utangmoto.db" onInit={migrate}>
        {/* AuthProvider needs the database, so it goes inside SQLiteProvider. */}
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

// The screens, grouped by who may see them.
// Stack.Protected hides its screens while `guard` is false. If a hidden
// screen is open (for example after Log out), the app goes back to "/"
// (app/index.tsx), which then picks the right screen.
function RootNavigator() {
  const { loading, ownerExists, ownerId } = useAuth();
  const isLoggedIn = !loading && ownerId !== null;

  return (
    <Stack screenOptions={headerOptions}>
      {/* The start screen. It shows a spinner while loading, then redirects. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />

      {/* Sign up: only before the store owner has made an account. */}
      <Stack.Protected guard={!loading && !ownerExists} redirectTo="/">
        <Stack.Screen name="auth/sign-up" />
      </Stack.Protected>

      {/* Log in: only when an account exists and nobody is logged in. */}
      <Stack.Protected guard={!loading && ownerExists && !isLoggedIn} redirectTo="/">
        <Stack.Screen name="auth/login" />
      </Stack.Protected>

      {/* Everything with customer data: only after logging in (privacy rule
          in CLAUDE.md). All customer screens live in app/customers/, so this
          one entry protects every one of them, including future screens. */}
      <Stack.Protected guard={isLoggedIn} redirectTo="/">
        {/* customers/ has its own Stack with headers, so hide this one. */}
        <Stack.Screen name="customers" options={{ headerShown: false }} />
        <Stack.Screen name="settings" />
      </Stack.Protected>
    </Stack>
  );
}
