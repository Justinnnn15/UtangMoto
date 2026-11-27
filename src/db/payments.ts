// payments.ts — queries for the payment table.
// There are deliberately NO update or delete functions here: a signed
// payment is locked. Mistakes are fixed with a correction (corrections.ts).

import type { SQLiteDatabase } from 'expo-sqlite';

import { isValidISODate, nowTimestamp } from '@/lib/dates';
import { isPositiveWholeNumber } from '@/lib/money';
import { getBalanceCents } from './customers';
import type { Payment } from './types';

export type NewPayment = {
  customerId: number;
  date: string; // 'YYYY-MM-DD'
  amountCents: number;
  note: string | null;
  signaturePath: string; // relative path of the saved signature PNG
};

// Saves a payment. Returns the new payment's id.
export async function insertPayment(db: SQLiteDatabase, input: NewPayment): Promise<number> {
  if (!isPositiveWholeNumber(input.amountCents)) {
    throw new Error('Amount must be more than 0.');
  }
  if (!isValidISODate(input.date)) {
    throw new Error('The date must be a real date.');
  }
  if (input.signaturePath.trim() === '') {
    throw new Error('The customer must sign first.');
  }
  const note = input.note?.trim() ? input.note.trim() : null;

  let paymentId = 0;
  // The balance check and the insert run in one transaction, so the
  // balance can't change between checking it and saving the payment.
  await db.withTransactionAsync(async () => {
    const balance = await getBalanceCents(db, input.customerId);
    if (input.amountCents > balance) {
      throw new Error('Payment cannot be more than the current balance.');
    }
    const result = await db.runAsync(
      `INSERT INTO payment (customer_id, date, amount_cents, note, signature_path, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [input.customerId, input.date, input.amountCents, note, input.signaturePath, nowTimestamp()],
    );
    paymentId = result.lastInsertRowId;
  });
  return paymentId;
}

// One payment, or null if it doesn't exist (for the entry details screen).
export async function getPayment(db: SQLiteDatabase, id: number): Promise<Payment | null> {
  return db.getFirstAsync<Payment>('SELECT * FROM payment WHERE id = ?;', [id]);
}

// All payments of one customer, newest first.
export async function listPaymentsForCustomer(
  db: SQLiteDatabase,
  customerId: number,
): Promise<Payment[]> {
  return db.getAllAsync<Payment>(
    'SELECT * FROM payment WHERE customer_id = ? ORDER BY date DESC, id DESC;',
    [customerId],
  );
}
