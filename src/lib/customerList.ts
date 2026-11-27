// customerList.ts — search and sort for the Customers screen.
// The list is already loaded from the database, so this is plain
// JavaScript and easy to test.

import type { CustomerSummary } from '@/db/customers';

export type CustomerSort = 'name' | 'balance' | 'overdue';

export const SORT_OPTIONS: { value: CustomerSort; label: string }[] = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'balance', label: 'Biggest balance' },
  { value: 'overdue', label: 'Overdue first' },
];

// Compares names alphabetically, ignoring upper/lower case.
function byName(a: CustomerSummary, b: CustomerSummary): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

export function filterAndSortCustomers(
  customers: CustomerSummary[],
  search: string,
  sort: CustomerSort,
): CustomerSummary[] {
  // Search: keep customers whose name contains the typed text, any case.
  const term = search.trim().toLowerCase();
  const matches = term === ''
    ? [...customers] // a copy, so sorting never changes the original list
    : customers.filter((customer) => customer.name.toLowerCase().includes(term));

  if (sort === 'balance') {
    // Biggest balance first; equal balances in name order.
    return matches.sort((a, b) => b.balanceCents - a.balanceCents || byName(a, b));
  }

  if (sort === 'overdue') {
    return matches.sort((a, b) => {
      // Overdue customers come before everyone else...
      if (a.isOverdue !== b.isOverdue) {
        return a.isOverdue ? -1 : 1;
      }
      // ...and among them, the one late the longest (earliest promised
      // date) comes first. 'YYYY-MM-DD' text compares like dates.
      if (a.isOverdue && b.isOverdue) {
        const byDate = a.earliestUnpaidPromisedDate!.localeCompare(b.earliestUnpaidPromisedDate!);
        if (byDate !== 0) {
          return byDate;
        }
      }
      return byName(a, b);
    });
  }

  return matches.sort(byName);
}
