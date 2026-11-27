// Tests for computeCustomerStatus: the balance and overdue rules in CLAUDE.md.
// Run with: npm test

import { computeCustomerStatus, type UtangForStatus } from './balance';

const TODAY = '2026-11-27';

// Small helper to make an utang row for a test.
function utang(id: number, date: string, promised: string, totalCents: number): UtangForStatus {
  return { id, date, promised_date: promised, total_cents: totalCents };
}

describe('computeCustomerStatus', () => {
  test('a new customer with nothing recorded owes 0 and is not overdue', () => {
    expect(computeCustomerStatus([], 0, 0, TODAY)).toEqual({
      balanceCents: 0,
      earliestUnpaidPromisedDate: null,
      isOverdue: false,
    });
  });

  test('balance = utang + corrections - payments', () => {
    const list = [utang(1, '2026-11-01', '2026-12-01', 50000)]; // ₱500.00
    // paid ₱120.00, correction -₱30.00  ->  500 - 120 - 30 = ₱350.00
    expect(computeCustomerStatus(list, 12000, -3000, TODAY).balanceCents).toBe(35000);
  });

  test('a past promised date with money still owed is overdue', () => {
    const list = [utang(1, '2026-11-01', '2026-11-20', 10000)];
    const status = computeCustomerStatus(list, 0, 0, TODAY);
    expect(status.isOverdue).toBe(true);
    expect(status.earliestUnpaidPromisedDate).toBe('2026-11-20');
  });

  test('a promised date of today is not overdue yet', () => {
    const list = [utang(1, '2026-11-01', TODAY, 10000)];
    expect(computeCustomerStatus(list, 0, 0, TODAY).isOverdue).toBe(false);
  });

  test('fully paid is never overdue, even with an old promised date', () => {
    const list = [utang(1, '2026-10-01', '2026-10-15', 10000)];
    const status = computeCustomerStatus(list, 10000, 0, TODAY);
    expect(status.balanceCents).toBe(0);
    expect(status.earliestUnpaidPromisedDate).toBeNull();
    expect(status.isOverdue).toBe(false);
  });

  test('payments pay off the oldest utang first', () => {
    const list = [
      utang(1, '2026-10-01', '2026-10-15', 10000), // old, past due
      utang(2, '2026-11-20', '2026-12-20', 5000), // new, not due yet
    ];
    // ₱100.00 paid: covers the old utang fully, so only the new one is unpaid.
    const status = computeCustomerStatus(list, 10000, 0, TODAY);
    expect(status.balanceCents).toBe(5000);
    expect(status.earliestUnpaidPromisedDate).toBe('2026-12-20');
    expect(status.isOverdue).toBe(false);
  });

  test('a partly paid old utang still counts as unpaid', () => {
    const list = [
      utang(1, '2026-10-01', '2026-10-15', 10000),
      utang(2, '2026-11-20', '2026-12-20', 5000),
    ];
    const status = computeCustomerStatus(list, 9999, 0, TODAY); // 1 centavo short
    expect(status.earliestUnpaidPromisedDate).toBe('2026-10-15');
    expect(status.isOverdue).toBe(true);
  });

  test('uses the earliest promised date among unpaid utang, not the newest utang', () => {
    const list = [
      utang(1, '2026-11-01', '2026-12-30', 10000),
      utang(2, '2026-11-10', '2026-11-25', 10000), // promised sooner than #1
    ];
    expect(computeCustomerStatus(list, 0, 0, TODAY).earliestUnpaidPromisedDate).toBe('2026-11-25');
  });

  test('works even if the utang list is not sorted', () => {
    const list = [
      utang(2, '2026-11-20', '2026-12-20', 5000),
      utang(1, '2026-10-01', '2026-10-15', 10000),
    ];
    expect(computeCustomerStatus(list, 10000, 0, TODAY).isOverdue).toBe(false);
  });

  test('a negative correction lowers the debt like a payment', () => {
    const list = [utang(1, '2026-10-01', '2026-10-15', 10000)];
    // Owner overcharged ₱100.00 and corrected it: nothing is owed.
    const status = computeCustomerStatus(list, 0, -10000, TODAY);
    expect(status.balanceCents).toBe(0);
    expect(status.isOverdue).toBe(false);
  });

  test('a positive correction makes an old paid utang unpaid again', () => {
    const list = [utang(1, '2026-10-01', '2026-10-15', 10000)];
    // Paid in full, then the owner found a ₱20.00 item that was missed (+₱20.00).
    // That ₱20.00 is still owed from the old utang, whose date has passed.
    const status = computeCustomerStatus(list, 10000, 2000, TODAY);
    expect(status.balanceCents).toBe(2000);
    expect(status.earliestUnpaidPromisedDate).toBe('2026-10-15');
    expect(status.isOverdue).toBe(true);
  });

  test('a balance with no utang at all (only a correction) has no promised date', () => {
    const status = computeCustomerStatus([], 0, 2000, TODAY);
    expect(status.balanceCents).toBe(2000);
    expect(status.earliestUnpaidPromisedDate).toBeNull();
    expect(status.isOverdue).toBe(false);
  });
});
