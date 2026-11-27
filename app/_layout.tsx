// _layout.tsx — the root of the app. Every screen is shown inside this.
// It sets up safe areas, opens the database, and creates one Stack
// navigator (screens slide on top of each other, and the Android back
// button goes to the previous screen).

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrate } from '@/db/migrate';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    // SafeAreaProvider measures the notch, status bar and gesture bar so
    // the Screen component can keep content away from them.
    <SafeAreaProvider>
      {/* SQLiteProvider opens utangmoto.db once for the whole app and runs
          migrate() before any screen shows. Screens get the database with
          useSQLiteContext(). */}
      <SQLiteProvider databaseName="utangmoto.db" onInit={migrate}>
        <StatusBar style="light" />
        <Stack
          // Same header style on every screen. Each screen sets its own title.
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: colors.onPrimary,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
