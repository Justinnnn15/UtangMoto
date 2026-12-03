// customerListState.ts — two small things the Customers screen must
// remember even when the screen itself is closed and opened again
// (for example after logging out and in, or after a restore):
//
//   1. The chosen sort. It stays the same for as long as the app is open.
//   2. The customer that was just added, so the list can scroll to them
//      and highlight their card once.
//
// They are plain variables in this file. A file's variables live as long
// as the app is running, and go back to the start values when the app is
// closed. No database or storage is needed for this.

import type { CustomerSort } from './customerList';

let savedSort: CustomerSort = 'name';
let justAddedId: number | null = null;

export function getSavedSort(): CustomerSort {
  return savedSort;
}

export function saveSort(sort: CustomerSort): void {
  savedSort = sort;
}

// Called by Add customer right after saving.
export function markJustAdded(customerId: number): void {
  justAddedId = customerId;
}

// Called by the Customers screen after it reloads. Returns the new
// customer's id ONCE, then forgets it, so the highlight shows only once.
export function takeJustAdded(): number | null {
  const id = justAddedId;
  justAddedId = null;
  return id;
}

// For tests: back to the start values.
export function resetCustomerListState(): void {
  savedSort = 'name';
  justAddedId = null;
}
