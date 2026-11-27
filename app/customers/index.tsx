// Customers (Home) screen (brief screen 3): every customer as a card, a
// floating + button to add one, and a message when there are none yet.
// Search, sort and the "Overdue" tag come in milestone 8.

import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import CustomerCard from '@/components/CustomerCard';
import EmptyState from '@/components/EmptyState';
import Screen from '@/components/Screen';
import { listCustomerSummaries, type CustomerSummary } from '@/db/customers';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

// Screens at least this wide (in dp) show the list in two columns.
const WIDE_SCREEN = 600;
// Size of the round + button (bigger than the 48 dp minimum).
const ADD_BUTTON_SIZE = 64;

export default function CustomersScreen() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<CustomerSummary[] | null>(null); // null = loading
  const [loadError, setLoadError] = useState<string | null>(null);

  const { width } = useWindowDimensions();
  const columns = width >= WIDE_SCREEN ? 2 : 1;

  // Reload every time this screen comes back into view, so a customer
  // added (or a balance changed) on another screen shows up straight away.
  useFocusEffect(
    useCallback(() => {
      let stillHere = true; // ignore a late result if we already left
      listCustomerSummaries(db)
        .then((list) => {
          if (stillHere) {
            setCustomers(list);
            setLoadError(null);
          }
        })
        .catch(() => {
          if (stillHere) {
            setLoadError('Could not load customers.');
          }
        });
      return () => {
        stillHere = false;
      };
    }, [db]),
  );

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Customers',
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={styles.headerButton}
            >
              <Text style={styles.headerButtonText}>Settings</Text>
            </Pressable>
          ),
        }}
      />

      {loadError ? <Text style={styles.error}>{loadError}</Text> : null}

      {customers === null ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
      ) : (
        <FlatList
          data={customers}
          // FlatList can't change its number of columns while showing, so
          // a new key makes it start fresh when the phone is rotated.
          key={columns}
          numColumns={columns}
          keyExtractor={(customer) => String(customer.id)}
          renderItem={({ item }) => (
            // Each card takes 100% or 50% of the width (no fixed pixels).
            <View style={{ width: `${100 / columns}%`, padding: spacing.xs }}>
              <CustomerCard
                customer={item}
                onPress={() =>
                  router.push({ pathname: '/customers/[id]', params: { id: String(item.id) } })
                }
              />
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No customers yet"
              message="Tap the + button to add your first customer."
            />
          }
          // flexGrow lets the empty message sit in the middle of the screen.
          // The bottom space keeps the last card clear of the + button.
          contentContainerStyle={styles.listContent}
        />
      )}

      <Pressable
        onPress={() => router.push('/customers/new')}
        accessibilityRole="button"
        accessibilityLabel="Add customer"
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
      >
        <Text style={styles.addButtonText} maxFontSizeMultiplier={1.3}>
          +
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerButton: {
    minHeight: MIN_TAP_SIZE,
    minWidth: MIN_TAP_SIZE,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: fontSize.body,
  },
  loading: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: ADD_BUTTON_SIZE + spacing.xl,
  },
  // The + button floats over the list in the bottom-right corner. Screen
  // already keeps this area clear of the gesture bar.
  addButton: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: ADD_BUTTON_SIZE,
    height: ADD_BUTTON_SIZE,
    borderRadius: radius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4, // Android shadow
  },
  addButtonPressed: {
    opacity: 0.8,
  },
  addButtonText: {
    color: colors.onPrimary,
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '600',
  },
});
