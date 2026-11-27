// Tests for buildLog: merging utang, payments and corrections. Run with: npm test

import type { Correction, Payment, Utang } from '@/db/types';
import { buildLog } from './log';

process.env.TZ = 'Asia/Manila'; // corrections get their date from local time

const utang = (id: number, date: string, createdAt: string): Utang => ({
  id, customer_id: 1, date, promised_date: date, total_cents: 1000,
  note: null, signature_path: 's.png', created_at: createdAt,
});
const payment = (id: number, date: string, createdAt: string): Payment => ({
  id, customer_id: 1, date, amount_cents: 500, note: 'cash', signature_path: 's.png', created_at: createdAt,
});
const correction = (id: number, createdAt: string): Correction => ({
  id, customer_id: 1, amount_cents: -200, reason: 'Overcharged', created_at: createdAt,
});

test('an empty customer has an empty log', () => {
  expect(buildLog([], [], [])).toEqual([]);
});

test('entries are newest date first, with all three kinds mixed', () => {
  const log = buildLog(
    [utang(1, '2026-11-01', '2026-11-01T02:00:00.000Z')],
    [payment(1, '2026-11-15', '2026-11-15T02:00:00.000Z')],
    [correction(1, '2026-11-20T02:00:00.000Z')],
  );
  expect(log.map((e) => e.key)).toEqual(['correction-1', 'payment-1', 'utang-1']);
});

test('on the same day, the one saved last comes first', () => {
  const log = buildLog(
    [utang(1, '2026-11-27', '2026-11-27T01:00:00.000Z')],
    [payment(7, '2026-11-27', '2026-11-27T05:00:00.000Z')],
    [],
  );
  expect(log.map((e) => e.key)).toEqual(['payment-7', 'utang-1']);
});

test('a correction is dated by local time and keeps its reason and sign', () => {
  // 2026-11-26 at 23:30 UTC is already Nov 27 in the Philippines.
  const [entry] = buildLog([], [], [correction(3, '2026-11-26T23:30:00.000Z')]);
  expect(entry).toMatchObject({ kind: 'correction', date: '2026-11-27', amountCents: -200, text: 'Overcharged' });
});
