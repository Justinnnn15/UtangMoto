// balance.ts — works out a customer's balance and whether they are overdue.
// This is plain math with no database code, so it can be unit-tested.
//
// Rules from CLAUDE.md:
//   balance = utang totals + corrections - payments   (never stored)
//   overdue = balance > 0 AND the earliest promised date among the
//             customer's UNPAID utang is before today
//
// Payments aren't linked to a specific utang, so to know which utang are
// still unpaid we assume payments pay off the OLDEST utang first, the way a
// paper notebook is usually settled.

export type UtangForStatus = {
  id: number;
  date: string; // 'YYYY-MM-DD'
  promised_date: string; // 'YYYY-MM-DD'
  total_cents: number;
};

export type CustomerStatus = {
  balanceCents: number;
  // The earliest promised date among unpaid utang, or null if none is unpaid.
  earliestUnpaidPromisedDate: string | null;
  isOverdue: boolean;
};

export function computeCustomerStatus(
  utangList: UtangForStatus[],
  paymentsCents: number, // sum of all payments
  correctionsCents: number, // sum of all corrections (can be negative)
  today: string, // 'YYYY-MM-DD'
): CustomerStatus {
  const utangCents = utangList.reduce((sum, u) => sum + u.total_cents, 0);
  const balanceCents = utangCents + correctionsCents - paymentsCents;

  // How much of the utang has been paid off. Corrections adjust this:
  // a negative correction (lowering the debt) counts like a payment, and a
  // positive one (debt that was missed) cancels part of what was paid.
  // It can't be below zero.
  const paidOffCents = Math.max(0, paymentsCents - correctionsCents);

  // Oldest first (same date: the one saved first).
  const oldestFirst = [...utangList].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
  );

  // Walk through the utang, adding up their totals. The first utang that
  // pushes the running total above the paid-off amount isn't fully paid,
  // so it and every utang after it count as unpaid.
  let runningTotal = 0;
  let earliestUnpaidPromisedDate: string | null = null;
  for (const utang of oldestFirst) {
    runningTotal += utang.total_cents;
    if (runningTotal > paidOffCents) {
      if (earliestUnpaidPromisedDate === null || utang.promised_date < earliestUnpaidPromisedDate) {
        earliestUnpaidPromisedDate = utang.promised_date;
      }
    }
  }

  // earliestUnpaidPromisedDate is only null with a balance > 0 when the
  // customer has no utang at all (just a positive correction). With no
  // promised date there is nothing to be late for, so they aren't overdue.
  const isOverdue =
    balanceCents > 0 &&
    earliestUnpaidPromisedDate !== null &&
    earliestUnpaidPromisedDate < today;

  return { balanceCents, earliestUnpaidPromisedDate, isOverdue };
}
