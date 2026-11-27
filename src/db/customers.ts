// customers.ts — queries for the customer table, plus each customer's
// balance and overdue status.

import type { SQLiteDatabase } from 'expo-sqlite';

import { computeCustomerStatus, type CustomerStatus, type UtangForStatus } from '@/lib/balance';
import { nowTimestamp, todayISO } from '@/lib/dates';
import { deleteFile } from '@/lib/files';
import type { Customer } from './types';

// A customer row plus the numbers calculated from their utang and payments.
export type CustomerSummary = Customer & CustomerStatus;

// The current balance in centavos: utang + corrections - payments.
// It is calculated every time, never stored (rule in CLAUDE.md).
export async function getBalanceCents(db: SQLiteDatabase, customerId: number): Promise<number> {
  const row = await db.getFirstAsync<{ balance_cents: number }>(
    `SELECT
       (SELECT COALESCE(SUM(total_cents), 0)  FROM utang      WHERE customer_id = ?)
     + (SELECT COALESCE(SUM(amount_cents), 0) FROM correction WHERE customer_id = ?)
     - (SELECT COALESCE(SUM(amount_cents), 0) FROM payment    WHERE customer_id = ?)
       AS balance_cents;`,
    [customerId, customerId, customerId],
  );
  return row?.balance_cents ?? 0;
}

export async function getCustomer(db: SQLiteDatabase, id: number): Promise<Customer | null> {
  return db.getFirstAsync<Customer>('SELECT * FROM customer WHERE id = ?;', [id]);
}

// One customer with balance and overdue status (for the profile screen).
export async function getCustomerSummary(
  db: SQLiteDatabase,
  id: number,
): Promise<CustomerSummary | null> {
  const customer = await getCustomer(db, id);
  if (!customer) {
    return null;
  }
  const utangList = await db.getAllAsync<UtangForStatus>(
    'SELECT id, date, promised_date, total_cents FROM utang WHERE customer_id = ?;',
    [id],
  );
  const sums = await db.getFirstAsync<{ payments: number; corrections: number }>(
    `SELECT
       (SELECT COALESCE(SUM(amount_cents), 0) FROM payment    WHERE customer_id = ?) AS payments,
       (SELECT COALESCE(SUM(amount_cents), 0) FROM correction WHERE customer_id = ?) AS corrections;`,
    [id, id],
  );
  const status = computeCustomerStatus(
    utangList,
    sums?.payments ?? 0,
    sums?.corrections ?? 0,
    todayISO(),
  );
  return { ...customer, ...status };
}

// Every customer with balance and overdue status (for the Customers list).
// It uses 4 queries in total, however many customers there are, instead of
// several queries per customer.
export async function listCustomerSummaries(db: SQLiteDatabase): Promise<CustomerSummary[]> {
  const customers = await db.getAllAsync<Customer>('SELECT * FROM customer ORDER BY name;');
  const allUtang = await db.getAllAsync<UtangForStatus & { customer_id: number }>(
    'SELECT id, customer_id, date, promised_date, total_cents FROM utang;',
  );
  const paymentSums = await db.getAllAsync<{ customer_id: number; total: number }>(
    'SELECT customer_id, SUM(amount_cents) AS total FROM payment GROUP BY customer_id;',
  );
  const correctionSums = await db.getAllAsync<{ customer_id: number; total: number }>(
    'SELECT customer_id, SUM(amount_cents) AS total FROM correction GROUP BY customer_id;',
  );

  // Turn the sums into lookups: customer id -> total.
  const paymentsById = new Map(paymentSums.map((row) => [row.customer_id, row.total]));
  const correctionsById = new Map(correctionSums.map((row) => [row.customer_id, row.total]));

  const today = todayISO();
  return customers.map((customer) => {
    const utangList = allUtang.filter((u) => u.customer_id === customer.id);
    const status = computeCustomerStatus(
      utangList,
      paymentsById.get(customer.id) ?? 0,
      correctionsById.get(customer.id) ?? 0,
      today,
    );
    return { ...customer, ...status };
  });
}

export type CustomerInput = {
  name: string;
  address: string;
  photoPath: string | null;
};

// Checks the required fields. The screens show these errors under the
// fields first; this is a second check so bad data never reaches the table.
function checkCustomerInput(input: CustomerInput): void {
  if (input.name.trim() === '') {
    throw new Error('Name is required.');
  }
  if (input.address.trim() === '') {
    throw new Error('Address is required.');
  }
}

// Adds a customer. Returns the new customer's id.
export async function insertCustomer(db: SQLiteDatabase, input: CustomerInput): Promise<number> {
  checkCustomerInput(input);
  const result = await db.runAsync(
    'INSERT INTO customer (name, address, photo_path, created_at) VALUES (?, ?, ?, ?);',
    [input.name.trim(), input.address.trim(), input.photoPath, nowTimestamp()],
  );
  return result.lastInsertRowId;
}

// Edits a customer's name, address or photo.
// (Customers can be edited; only signed utang and payments are locked.)
export async function updateCustomer(
  db: SQLiteDatabase,
  id: number,
  input: CustomerInput,
): Promise<void> {
  checkCustomerInput(input);
  await db.runAsync('UPDATE customer SET name = ?, address = ?, photo_path = ? WHERE id = ?;', [
    input.name.trim(),
    input.address.trim(),
    input.photoPath,
    id,
  ]);
}

// Deletes a customer, but only if they owe nothing (rule in CLAUDE.md).
// Their utang, items, payments and corrections are deleted with them
// (ON DELETE CASCADE in schema.ts), and so are their photo and signatures.
export async function deleteCustomer(db: SQLiteDatabase, id: number): Promise<void> {
  const customer = await getCustomer(db, id);
  if (!customer) {
    return;
  }
  const balance = await getBalanceCents(db, id);
  if (balance > 0) {
    throw new Error('This customer still has a balance and cannot be deleted.');
  }

  // Collect the file paths BEFORE the rows that hold them are deleted.
  const signatures = await db.getAllAsync<{ signature_path: string }>(
    `SELECT signature_path FROM utang   WHERE customer_id = ?
     UNION ALL
     SELECT signature_path FROM payment WHERE customer_id = ?;`,
    [id, id],
  );

  await db.runAsync('DELETE FROM customer WHERE id = ?;', [id]);

  // Delete the files only after the rows are gone. If this step fails, we
  // are left with an unused file, never with a row pointing at nothing.
  if (customer.photo_path) {
    deleteFile(customer.photo_path);
  }
  for (const row of signatures) {
    deleteFile(row.signature_path);
  }
}
