// Tests for search and sort on the Customers screen. Run with: npm test

import type { CustomerSummary } from '@/db/customers';
import { compareCustomers, filterAndSortCustomers, matchesSearch, SORT_OPTIONS } from './customerList';

// Small helper to make a made-up customer for a test.
function customer(
  id: number,
  name: string,
  balanceCents: number,
  overdueSince: string | null = null, // promised date if overdue
  createdAt = '2026-11-01T00:00:00.000Z', // when the customer was added
): CustomerSummary {
  return {
    id,
    name,
    address: 'Test Street',
    photo_path: null,
    created_at: createdAt,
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

describe('Newest first', () => {
  const byDate = [
    customer(1, 'Old Customer', 0, null, '2026-10-01T08:00:00.000Z'),
    customer(2, 'Newest Customer', 0, null, '2026-11-27T09:30:00.000Z'),
    customer(3, 'Middle Customer', 0, null, '2026-11-15T12:00:00.000Z'),
  ];

  test('is one of the sort options', () => {
    expect(SORT_OPTIONS.map((option) => option.value)).toContain('newest');
    expect(SORT_OPTIONS.find((option) => option.value === 'newest')?.label).toBe('Newest first');
  });

  test('puts the most recently added customer on top', () => {
    expect(names(filterAndSortCustomers(byDate, '', 'newest'))).toEqual([
      'Newest Customer',
      'Middle Customer',
      'Old Customer',
    ]);
  });

  test('a customer added just now goes straight to the top', () => {
    const withNew = [...byDate, customer(9, 'Just Added', 0, null, '2026-11-27T10:00:00.000Z')];
    expect(names(filterAndSortCustomers(withNew, '', 'newest'))[0]).toBe('Just Added');
  });
});

describe('ties always fall back to name A–Z', () => {
  // Same balance, same overdue state and same added time for everyone,
  // listed in a mixed-up order.
  const sameEverything = [
    customer(1, 'Carla', 10000, '2026-11-10', '2026-11-01T00:00:00.000Z'),
    customer(2, 'alma', 10000, '2026-11-10', '2026-11-01T00:00:00.000Z'),
    customer(3, 'Bert', 10000, '2026-11-10', '2026-11-01T00:00:00.000Z'),
  ];

  test.each(['name', 'balance', 'overdue', 'newest'] as const)('in "%s" sort', (sort) => {
    expect(names(filterAndSortCustomers(sameEverything, '', sort))).toEqual(['alma', 'Bert', 'Carla']);
  });

  test('the order is the same however the loaded list was ordered', () => {
    const reversed = [...sameEverything].reverse();
    for (const sort of ['name', 'balance', 'overdue', 'newest'] as const) {
      expect(filterAndSortCustomers(reversed, '', sort)).toEqual(
        filterAndSortCustomers(sameEverything, '', sort),
      );
    }
  });

  test('two customers with exactly the same name keep the order they were added in', () => {
    const twins = [customer(7, 'Juan Cruz', 0), customer(3, 'Juan Cruz', 0)];
    expect(filterAndSortCustomers(twins, '', 'name').map((c) => c.id)).toEqual([3, 7]);
  });

  test('compareCustomers only says "equal" for the very same customer', () => {
    const a = customer(1, 'Same', 0);
    const b = customer(2, 'Same', 0);
    expect(compareCustomers('balance')(a, b)).not.toBe(0);
    expect(compareCustomers('balance')(a, a)).toBe(0);
  });
});

describe('sorting applies to search results', () => {
  test.each([
    ['name', ['Ben Dela Cruz', 'Jose Cruz']],
    ['balance', ['Ben Dela Cruz', 'Jose Cruz']],
    ['overdue', ['Ben Dela Cruz', 'Jose Cruz']],
  ] as const)('"cruz" sorted by %s', (sort, expected) => {
    expect(names(filterAndSortCustomers(list, 'cruz', sort))).toEqual(expected);
  });

  test('changing the sort while a search is typed re-orders only the matches', () => {
    const many = [
      customer(1, 'Ana Cruz', 100, null, '2026-11-03T00:00:00.000Z'),
      customer(2, 'Ben Cruz', 900, null, '2026-11-01T00:00:00.000Z'),
      customer(3, 'Cora Santos', 5000, null, '2026-11-05T00:00:00.000Z'),
      customer(4, 'Dan Cruz', 500, null, '2026-11-04T00:00:00.000Z'),
    ];
    expect(names(filterAndSortCustomers(many, 'cruz', 'name'))).toEqual(['Ana Cruz', 'Ben Cruz', 'Dan Cruz']);
    expect(names(filterAndSortCustomers(many, 'cruz', 'balance'))).toEqual(['Ben Cruz', 'Dan Cruz', 'Ana Cruz']);
    expect(names(filterAndSortCustomers(many, 'cruz', 'newest'))).toEqual(['Dan Cruz', 'Ana Cruz', 'Ben Cruz']);
  });

  test('matchesSearch: empty search matches everyone; otherwise any-case "contains"', () => {
    expect(matchesSearch(customer(1, 'Ana Reyes', 0), '  ')).toBe(true);
    expect(matchesSearch(customer(1, 'Ana Reyes', 0), 'REY')).toBe(true);
    expect(matchesSearch(customer(1, 'Ana Reyes', 0), 'cruz')).toBe(false);
  });
});
