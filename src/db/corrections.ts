// corrections.ts — queries for the correction table.
// A correction fixes a mistake in a locked utang or payment by adding or
// subtracting an amount, with a reason. The screen must check the owner's
// password BEFORE calling insertCorrection (added in milestone 7).

import type { SQLiteDatabase } from 'expo-sqlite';

import { nowTimestamp } from '@/lib/dates';
import { getBalanceCents } from './customers';
import type { Correction } from './types';

export type NewCorrection = {
  customerId: number;
  amountCents: number; // positive adds to the balance, negative lowers it
  reason: string;
};

// Saves a correction. Returns the new correction's id.
export async function insertCorrection(
  db: SQLiteDatabase,
  input: NewCorrection,
): Promise<number> {
  if (!Number.isInteger(input.amountCents) || input.amountCents === 0) {
    throw new Error('Enter an amount other than 0.');
  }
  const reason = input.reason.trim();
  if (reason === '') {
    throw new Error('A reason is required.');
  }

  let correctionId = 0;
  await db.withTransactionAsync(async () => {
    // A customer can't end up with a negative balance (the store owing
    // them money). This is the same idea as "no payment above the balance".
    const balance = await getBalanceCents(db, input.customerId);
    if (balance + input.amountCents < 0) {
      throw new Error('This correction would make the balance less than 0.');
    }
    const result = await db.runAsync(
      'INSERT INTO correction (customer_id, amount_cents, reason, created_at) VALUES (?, ?, ?, ?);',
      [input.customerId, input.amountCents, reason, nowTimestamp()],
    );
    correctionId = result.lastInsertRowId;
  });
  return correctionId;
}

// All corrections of one customer, newest first.
export async function listCorrectionsForCustomer(
  db: SQLiteDatabase,
  customerId: number,
): Promise<Correction[]> {
  return db.getAllAsync<Correction>(
    'SELECT * FROM correction WHERE customer_id = ? ORDER BY created_at DESC, id DESC;',
    [customerId],
  );
}
