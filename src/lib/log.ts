// log.ts — merges a customer's utang, payments and corrections into one
// list for the profile screen, newest first.

import type { Correction, Payment, Utang } from '@/db/types';
import { localDateOf } from './dates';

export type LogEntry = {
  key: string; // unique in the list, e.g. 'utang-3'
  kind: 'utang' | 'payment' | 'correction';
  id: number; // the row's id in its own table
  date: string; // 'YYYY-MM-DD'
  amountCents: number; // utang and payments: positive; corrections: + or -
  text: string | null; // the note (utang, payment) or the reason (correction)
  createdAt: string; // used to order entries saved on the same day
};

export function buildLog(
  utangList: Utang[],
  payments: Payment[],
  corrections: Correction[],
): LogEntry[] {
  const entries: LogEntry[] = [
    ...utangList.map((u) => ({
      key: `utang-${u.id}`,
      kind: 'utang' as const,
      id: u.id,
      date: u.date,
      amountCents: u.total_cents,
      text: u.note,
      createdAt: u.created_at,
    })),
    ...payments.map((p) => ({
      key: `payment-${p.id}`,
      kind: 'payment' as const,
      id: p.id,
      date: p.date,
      amountCents: p.amount_cents,
      text: p.note,
      createdAt: p.created_at,
    })),
    ...corrections.map((c) => ({
      key: `correction-${c.id}`,
      kind: 'correction' as const,
      id: c.id,
      date: localDateOf(c.created_at), // corrections are dated the day they were made
      amountCents: c.amount_cents,
      text: c.reason,
      createdAt: c.created_at,
    })),
  ];

  // Newest date first. On the same date, the one saved last comes first.
  // (Both are text in a sortable format, so plain text comparison works.)
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}
