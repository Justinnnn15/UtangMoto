// customerList.ts — search and sort for the Customers screen.
// The list is already loaded from the database, so this is plain
// JavaScript and easy to test.

import type { CustomerSummary } from '@/db/customers';

export type CustomerSort = 'name' | 'balance' | 'overdue' | 'newest';

export const SORT_OPTIONS: { value: CustomerSort; label: string }[] = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'balance', label: 'Biggest balance' },
  { value: 'overdue', label: 'Overdue first' },
  { value: 'newest', label: 'Newest first' },
];

// Name A–Z, ignoring upper/lower case and accents. Every sort ends with
// this, so customers that are equal on the main rule never swap places
// at random. Two customers with exactly the same name are kept in the
// order they were added (by id), so even they never jump around.
function byName(a: CustomerSummary, b: CustomerSummary): number {
  return (
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
    a.name.localeCompare(b.name) ||
    a.id - b.id
  );
}

// Overdue customers first; among them, the one late the longest (earliest
// promised date) first. 'YYYY-MM-DD' text compares like dates.
function byOverdue(a: CustomerSummary, b: CustomerSummary): number {
  if (a.isOverdue !== b.isOverdue) {
    return a.isOverdue ? -1 : 1;
  }
  if (a.isOverdue && b.isOverdue) {
    return a.earliestUnpaidPromisedDate!.localeCompare(b.earliestUnpaidPromisedDate!);
  }
  return 0;
}

// The compare function for each sort. "a || b" means: use the first rule,
// and only when it says "equal" (0) use the next one.
export function compareCustomers(sort: CustomerSort) {
  return (a: CustomerSummary, b: CustomerSummary): number => {
    switch (sort) {
      case 'balance': // biggest balance first
        return b.balanceCents - a.balanceCents || byName(a, b);
      case 'overdue':
        return byOverdue(a, b) || byName(a, b);
      case 'newest': // most recently added first (created_at is an ISO timestamp)
        return b.created_at.localeCompare(a.created_at) || byName(a, b);
      case 'name':
      default:
        return byName(a, b);
    }
  };
}

// True when the customer's name contains the search text, in any case.
// An empty search matches everyone.
export function matchesSearch(customer: CustomerSummary, search: string): boolean {
  const term = search.trim().toLowerCase();
  return term === '' || customer.name.toLowerCase().includes(term);
}

// What the list shows: the customers matching the search, in the chosen
// order. It always works on a fresh copy of the newest data, so the result
// is never an old, already-sorted list.
export function filterAndSortCustomers(
  customers: CustomerSummary[],
  search: string,
  sort: CustomerSort,
): CustomerSummary[] {
  // filter() makes a new array, so sorting never changes the original list.
  return customers.filter((customer) => matchesSearch(customer, search)).sort(compareCustomers(sort));
}
