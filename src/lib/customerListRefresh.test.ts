// Tests for keeping the Customers list right when the screen comes back
// into view. Run with: npm test
//
// The real screen needs a phone, so here we play the same steps it does:
//   focus  -> reloadOnFocus(load, onLoaded) loads the customers again
//   render -> filterAndSortCustomers(customers, search, sort)
//   blur   -> the function reloadOnFocus returned is called
// with a made-up "database" (a plain array) standing in for SQLite.

import type { CustomerSummary } from '@/db/customers';
import { filterAndSortCustomers, type CustomerSort } from './customerList';
import {
  getSavedSort,
  markJustAdded,
  resetCustomerListState,
  saveSort,
  takeJustAdded,
} from './customerListState';
import { reloadOnFocus } from './reloadOnFocus';

function customer(id: number, name: string, balanceCents: number, createdAt: string): CustomerSummary {
  return {
    id,
    name,
    address: 'Test Street',
    photo_path: null,
    created_at: createdAt,
    balanceCents,
    earliestUnpaidPromisedDate: null,
    isOverdue: false,
  };
}

// Lets a test finish waiting promises (the "database" answers right away,
// but .then() still runs a moment later).
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => resetCustomerListState());

describe('reloadOnFocus', () => {
  test('loads fresh data every time the screen gets focus', async () => {
    let calls = 0;
    const results: number[] = [];
    const load = async () => ++calls;

    const blur1 = reloadOnFocus(load, (n) => results.push(n), () => {});
    await settle();
    blur1();
    const blur2 = reloadOnFocus(load, (n) => results.push(n), () => {});
    await settle();
    blur2();

    expect(calls).toBe(2);
    expect(results).toEqual([1, 2]);
  });

  test('a load that finishes after the screen lost focus is ignored', async () => {
    let finish: (value: string) => void = () => {};
    const slowLoad = () => new Promise<string>((resolve) => (finish = resolve));
    const results: string[] = [];

    const blur = reloadOnFocus(slowLoad, (r) => results.push(r), () => {});
    blur(); // the owner left before the database answered
    finish('old data');
    await settle();

    expect(results).toEqual([]);
  });

  test('a failed load reports an error instead of keeping old data silently', async () => {
    const errors: unknown[] = [];
    reloadOnFocus(() => Promise.reject(new Error('disk')), () => {}, (e) => errors.push(e));
    await settle();
    expect(errors).toHaveLength(1);
  });
});

describe('customer list state', () => {
  test('the chosen sort is kept (it does not reset to Name)', () => {
    expect(getSavedSort()).toBe('name');
    saveSort('newest');
    expect(getSavedSort()).toBe('newest');
  });

  test('the just-added customer is given out only once', () => {
    markJustAdded(42);
    expect(takeJustAdded()).toBe(42);
    expect(takeJustAdded()).toBeNull(); // no second highlight on the next visit
  });
});

// The whole Customers screen, played step by step.
describe('Customers screen coming back into view', () => {
  let database: CustomerSummary[];
  let screen: { customers: CustomerSummary[]; search: string; sort: CustomerSort; highlightId: number | null };
  let blur: () => void;

  // What the screen does when it opens or comes back into view.
  async function focus() {
    blur = reloadOnFocus(
      async () => database.map((c) => ({ ...c })), // a fresh copy, like a new query
      (list) => {
        screen.customers = list;
        const newId = takeJustAdded();
        if (list.some((c) => c.id === newId)) {
          screen.highlightId = newId;
        }
      },
      () => {},
    );
    await settle();
  }

  // Opening a screen on top (Add customer, a profile, Settings).
  const leave = () => blur();
  const shownNames = () =>
    filterAndSortCustomers(screen.customers, screen.search, screen.sort).map((c) => c.name);

  beforeEach(async () => {
    database = [
      customer(1, 'Ana Reyes', 5000, '2026-11-01T08:00:00.000Z'),
      customer(2, 'Ben Cruz', 20000, '2026-11-02T08:00:00.000Z'),
    ];
    // Like useState(getSavedSort) when the screen is first drawn.
    screen = { customers: [], search: '', sort: getSavedSort(), highlightId: null };
    await focus();
  });

  test('after Add customer the new customer is in the list, in sort order, and highlighted', async () => {
    screen.sort = 'name';
    leave(); // opens Add customer
    database.push(customer(3, 'Aaron Lim', 0, '2026-11-27T10:00:00.000Z'));
    markJustAdded(3);
    await focus(); // router.back()

    expect(shownNames()).toEqual(['Aaron Lim', 'Ana Reyes', 'Ben Cruz']);
    expect(screen.highlightId).toBe(3);
  });

  test('"Newest first" shows a just-added customer on top', async () => {
    screen.sort = 'newest';
    leave();
    database.push(customer(3, 'Zed Uy', 0, '2026-11-27T10:00:00.000Z'));
    markJustAdded(3);
    await focus();
    expect(shownNames()[0]).toBe('Zed Uy');
  });

  test('after a name change (Edit customer) the list re-sorts', async () => {
    leave();
    database[0] = { ...database[0], name: 'Zoe Reyes' };
    await focus();
    expect(shownNames()).toEqual(['Ben Cruz', 'Zoe Reyes']);
  });

  test('after New utang / Record payment / Add correction the balance order updates', async () => {
    screen.sort = 'balance';
    expect(shownNames()).toEqual(['Ben Cruz', 'Ana Reyes']);
    leave();
    database[0] = { ...database[0], balanceCents: 90000 }; // a big new utang for Ana
    await focus();
    expect(shownNames()).toEqual(['Ana Reyes', 'Ben Cruz']);
  });

  test('after Delete customer the card is gone', async () => {
    leave();
    database = database.filter((c) => c.id !== 1);
    await focus();
    expect(shownNames()).toEqual(['Ben Cruz']);
  });

  test('the sort chosen before leaving is still chosen when the screen is opened again (e.g. after Restore)', async () => {
    saveSort('balance'); // what changeSort() does
    leave();
    // Restore logs out, so the screen is closed and later drawn again from scratch:
    screen = { customers: [], search: '', sort: getSavedSort(), highlightId: null };
    await focus();
    expect(screen.sort).toBe('balance');
    expect(shownNames()).toEqual(['Ben Cruz', 'Ana Reyes']);
  });

  test('a typed search stays, and the reloaded results are still sorted', async () => {
    screen.search = 'r';
    screen.sort = 'balance';
    leave();
    database.push(customer(3, 'Rosa Ramos', 50000, '2026-11-27T10:00:00.000Z'));
    await focus();
    expect(shownNames()).toEqual(['Rosa Ramos', 'Ben Cruz', 'Ana Reyes']);
  });
});
