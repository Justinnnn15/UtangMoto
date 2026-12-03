// _layout.tsx — the root of the app. Every screen is shown inside this.
// It sets up safe areas, opens the database, tracks the login, and decides
// which screens are allowed to open.

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrate } from '@/db/migrate';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { screenAccess } from '@/lib/authRoutes';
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

// The screens, grouped by who may see them (rules in src/lib/authRoutes.ts).
// Stack.Protected hides its screens while `guard` is false. If a hidden
// screen is open (for example after Log out), the app goes back to "/"
// (app/index.tsx), which then picks the right screen.
// Every screen must be listed in a group here: a screen left out would be
// open to anyone.
function RootNavigator() {
  const { loading, ownerExists, ownerId, pendingRecoveryCode } = useAuth();
  const access = screenAccess({
    loading,
    ownerExists,
    loggedIn: ownerId !== null,
    showingRecoveryCode: pendingRecoveryCode !== null,
  });

  return (
    <Stack screenOptions={headerOptions}>
      {/* The start screen. It shows a spinner while loading, then redirects. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />

      {/* Sign up: ONLY on the very first launch, before any account exists. */}
      <Stack.Protected guard={access.signUp} redirectTo="/">
        <Stack.Screen name="auth/sign-up" options={{ headerShown: false }} />
      </Stack.Protected>

      {/* The new recovery code, right after sign-up or a password reset. */}
      <Stack.Protected guard={access.recoveryCode} redirectTo="/">
        <Stack.Screen name="auth/recovery-code" options={{ headerBackVisible: false }} />
      </Stack.Protected>

      {/* Log in and Forgot password: an account exists, nobody logged in. */}
      <Stack.Protected guard={access.logIn} redirectTo="/">
        {/* Sign up and Log in draw their own title (AuthLayout), so no header bar. */}
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/forgot-password" />
      </Stack.Protected>

      {/* Everything with customer data: only after logging in (privacy rule
          in CLAUDE.md). customers/ and settings/ each have their own Stack,
          so one entry protects every screen inside, including future ones. */}
      <Stack.Protected guard={access.app} redirectTo="/">
        <Stack.Screen name="customers" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
