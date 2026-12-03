// Customers (Home) screen (brief screen 3): every customer as a card (with
// a red "Overdue" tag when late), search by name, sort by name / biggest
// balance / overdue first / newest first, a floating + button to add a
// customer, and a message when there is nothing to show.
//
// Keeping the list right:
// - It reloads from the database EVERY time this screen comes back into
//   view (after add, edit, utang, payment, correction, delete, restore).
// - The search and sort are applied to that fresh data on every render,
//   so the order always matches the newest balances and names.
// - The chosen sort is kept in customerListState.ts, so it survives this
//   screen being closed and opened again.
// - After Add customer, the list scrolls to the new card and highlights it.

import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import ChoiceButtons from '@/components/ChoiceButtons';
import CustomerCard from '@/components/CustomerCard';
import EmptyState from '@/components/EmptyState';
import FormField from '@/components/FormField';
import Screen from '@/components/Screen';
import { listCustomerSummaries, type CustomerSummary } from '@/db/customers';
import {
  filterAndSortCustomers,
  matchesSearch,
  SORT_OPTIONS,
  type CustomerSort,
} from '@/lib/customerList';
import { getSavedSort, saveSort, takeJustAdded } from '@/lib/customerListState';
import { reloadOnFocus } from '@/lib/reloadOnFocus';
import { createTapGuard } from '@/lib/tapGuards';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

// Screens at least this wide (in dp) show the list in two columns.
const WIDE_SCREEN = 600;
// Size of the round + button (bigger than the 48 dp minimum).
const ADD_BUTTON_SIZE = 64;
// How long a just-added customer's card stays highlighted.
const HIGHLIGHT_MS = 2500;

export default function CustomersScreen() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<CustomerSummary[] | null>(null); // null = loading
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  // Starts with the sort chosen last time (not always 'name').
  const [sort, setSort] = useState<CustomerSort>(getSavedSort);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const listRef = useRef<FlatList<CustomerSummary>>(null);
  // The customer to scroll to once the list has been drawn with them in it.
  const scrollToId = useRef<number | null>(null);
  const scrollRetried = useRef(false); // retry a failed scroll only once
  // A quick double tap on + or Settings opens the screen only once.
  const tapGuard = useRef(createTapGuard()).current;

  const { width } = useWindowDimensions();
  const columns = width >= WIDE_SCREEN ? 2 : 1;

  function changeSort(value: CustomerSort) {
    setSort(value);
    saveSort(value); // remembered for the rest of the time the app is open
  }

  // Reload every time this screen comes back into view, so a customer
  // added (or a balance changed) on another screen shows up straight away.
  useFocusEffect(
    useCallback(
      () =>
        reloadOnFocus(
          () => listCustomerSummaries(db),
          (list) => {
            setCustomers(list);
            setLoadError(null);

            // Just came back from Add customer? Then show them off.
            const newId = takeJustAdded();
            const added = list.find((customer) => customer.id === newId);
            if (added) {
              // If an old search would hide the new customer, clear it.
              setSearch((current) => (matchesSearch(added, current) ? current : ''));
              setHighlightId(added.id);
              scrollToId.current = added.id;
              // TalkBack says it out loud, since the highlight is only visual.
              AccessibilityInfo.announceForAccessibility(`${added.name} added`);
            }
          },
          () => setLoadError('Could not load customers.'),
        ),
      [db],
    ),
  );

  // What the list shows: only names matching the search, in the chosen
  // order. Worked out again whenever the data, the search or the sort
  // changes, so the order is never left over from older data.
  const shown = useMemo(
    () => (customers ? filterAndSortCustomers(customers, search, sort) : []),
    [customers, search, sort],
  );

  // Scroll to the just-added customer once they are in the shown list.
  useEffect(() => {
    const id = scrollToId.current;
    const index = shown.findIndex((customer) => customer.id === id);
    if (id === null || index < 0) {
      return;
    }
    scrollToId.current = null;
    scrollRetried.current = false;
    // With two columns, FlatList counts rows, not cards.
    const row = Math.floor(index / columns);
    // Wait one frame so the list has drawn the new data first.
    requestAnimationFrame(() =>
      listRef.current?.scrollToIndex({ index: row, viewPosition: 0.3, animated: true }),
    );
  }, [shown, columns]);

  // Take the highlight away again after a short moment.
  useEffect(() => {
    if (highlightId === null) {
      return;
    }
    const timer = setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightId]);

  // Search and sort sit at the top of the list and scroll with it, so the
  // cards get the most room on small or sideways screens.
  const listHeader = (
    <View style={styles.listHeader}>
      <FormField
        label="Search"
        value={search}
        onChangeText={setSearch}
        placeholder="Customer name"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      <ChoiceButtons label="Sort" options={SORT_OPTIONS} value={sort} onChange={changeSort} />
    </View>
  );

  // Two different empty messages: no customers at all, or none match.
  const emptyMessage =
    customers && customers.length > 0 ? (
      <EmptyState title={`No one named "${search.trim()}"`} message="Check the spelling, or clear the search." />
    ) : (
      <EmptyState title="No customers yet" message="Tap + to write down your first customer." />
    );

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Customers',
          headerRight: () => (
            <Pressable
              onPress={() => tapGuard(() => router.push('/settings'))}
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
          ref={listRef}
          data={shown}
          // FlatList only redraws cards when its data changes. extraData
          // makes it redraw when the highlight switches on or off too.
          extraData={highlightId}
          ListHeaderComponent={listHeader}
          // Lets a tap on a card work while the search keyboard is open.
          keyboardShouldPersistTaps="handled"
          // FlatList can't change its number of columns while showing, so
          // a new key makes it start fresh when the phone is rotated.
          key={columns}
          numColumns={columns}
          keyExtractor={(customer) => String(customer.id)}
          renderItem={({ item }) => (
            // Each row takes 100% or 50% of the width (no fixed pixels).
            <View style={{ width: `${100 / columns}%`, paddingHorizontal: columns > 1 ? spacing.sm : 0 }}>
              <CustomerCard
                customer={item}
                highlighted={item.id === highlightId}
                onPress={() =>
                  router.push({ pathname: '/customers/[id]', params: { id: String(item.id) } })
                }
              />
            </View>
          )}
          ListEmptyComponent={emptyMessage}
          // A card far down the list may not be measured yet. Then jump
          // close to it first, and try once more when it has been drawn.
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            if (scrollRetried.current) {
              return;
            }
            scrollRetried.current = true;
            listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
            setTimeout(
              () => listRef.current?.scrollToIndex({ index, viewPosition: 0.3, animated: true }),
              100,
            );
          }}
          // flexGrow lets the empty message sit in the middle of the screen.
          // The bottom space keeps the last card clear of the + button.
          contentContainerStyle={styles.listContent}
        />
      )}

      <Pressable
        onPress={() => tapGuard(() => router.push('/customers/new'))}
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
    color: colors.primary,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: fontSize.body,
  },
  listHeader: {
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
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
    elevation: 2, // a small shadow, so it reads as floating over the list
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
