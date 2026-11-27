// Tests for search and sort on the Customers screen. Run with: npm test

import type { CustomerSummary } from '@/db/customers';
import { filterAndSortCustomers } from './customerList';

// Small helper to make a made-up customer for a test.
function customer(
  id: number,
  name: string,
  balanceCents: number,
  overdueSince: string | null = null, // promised date if overdue
): CustomerSummary {
  return {
    id,
    name,
    address: 'Test Street',
    photo_path: null,
    created_at: '2026-11-01T00:00:00.000Z',
    balanceCents,
    earliestUnpaidPromisedDate: overdueSince,
    isOverdue: overdueSince !== null,
  };
}

const list = [
  customer(1, 'maria Santos', 20000),
  customer(2, 'Ana Reyes', 50000, '2026-11-20'),
  customer(3, 'Jose Cruz', 0),
  customer(4, 'Ben Dela Cruz', 50000, '2026-11-10'),
];

const names = (result: CustomerSummary[]) => result.map((c) => c.name);

test('sort by name is A–Z and ignores upper/lower case', () => {
  expect(names(filterAndSortCustomers(list, '', 'name'))).toEqual([
    'Ana Reyes',
    'Ben Dela Cruz',
    'Jose Cruz',
    'maria Santos',
  ]);
});

test('biggest balance first; equal balances in name order', () => {
  expect(names(filterAndSortCustomers(list, '', 'balance'))).toEqual([
    'Ana Reyes',
    'Ben Dela Cruz',
    'maria Santos',
    'Jose Cruz',
  ]);
});

test('overdue first, the longest overdue at the top, then the rest by name', () => {
  expect(names(filterAndSortCustomers(list, '', 'overdue'))).toEqual([
    'Ben Dela Cruz', // promised Nov 10
    'Ana Reyes', // promised Nov 20
    'Jose Cruz',
    'maria Santos',
  ]);
});

test('search keeps names containing the text, in any case, with spaces trimmed', () => {
  expect(names(filterAndSortCustomers(list, '  cruz ', 'name'))).toEqual([
    'Ben Dela Cruz',
    'Jose Cruz',
  ]);
  expect(names(filterAndSortCustomers(list, 'MARIA', 'name'))).toEqual(['maria Santos']);
  expect(filterAndSortCustomers(list, 'zzz', 'name')).toEqual([]);
});

test('sorting never changes the original list', () => {
  const before = names(list);
  filterAndSortCustomers(list, '', 'balance');
  expect(names(list)).toEqual(before);
});
