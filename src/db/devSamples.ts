// devSamples.ts — TEMPORARY test data for milestone 5 only.
// Until milestone 6 adds the New utang screen, these let the student see
// the profile log, the details screens and Delete working on the phone.
// The buttons that call these only appear in development (__DEV__).
// TODO (milestone 6): delete this file and the buttons that use it.

import type { SQLiteDatabase } from 'expo-sqlite';

import { todayISO } from '@/lib/dates';
import { insertCorrection } from './corrections';
import { getBalanceCents } from './customers';
import { insertPayment } from './payments';
import { insertUtang } from './utang';

// Adds a ₱500.00 utang (2 items) and a ₱120.00 payment: balance +₱380.00.
// The signature files don't exist, so the signature boxes show up empty.
export async function addSampleUtangAndPayment(db: SQLiteDatabase, customerId: number) {
  const today = todayISO();
  const inAWeek = todayISO(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  await insertUtang(db, {
    customerId,
    date: today,
    promisedDate: inAWeek,
    note: 'Sample utang (testing only)',
    signaturePath: 'signatures/sample-missing.png',
    items: [
      { itemName: 'Rice 1kg', quantity: 2, unitPriceCents: 20000 },
      { itemName: 'Sardines', quantity: 4, unitPriceCents: 2500 },
    ],
  });
  await insertPayment(db, {
    customerId,
    date: today,
    amountCents: 12000,
    note: 'Sample payment (testing only)',
    signaturePath: 'signatures/sample-missing.png',
  });
}

// Adds a negative correction equal to the balance, bringing it to ₱0.00.
export async function addSampleZeroingCorrection(db: SQLiteDatabase, customerId: number) {
  const balance = await getBalanceCents(db, customerId);
  if (balance > 0) {
    await insertCorrection(db, {
      customerId,
      amountCents: -balance,
      reason: 'Sample correction (testing only)',
    });
  }
}
