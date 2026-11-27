// utang.ts — queries for the utang and utang_item tables.
// There are deliberately NO update or delete functions here: a signed utang
// is locked. Mistakes are fixed with a correction (corrections.ts).

import type { SQLiteDatabase } from 'expo-sqlite';

import { isValidISODate, nowTimestamp } from '@/lib/dates';
import { isPositiveWholeNumber, itemsTotalCents } from '@/lib/money';
import type { Utang, UtangItem } from './types';

export type NewUtangItem = {
  itemName: string;
  quantity: number;
  unitPriceCents: number;
};

export type NewUtang = {
  customerId: number;
  date: string; // 'YYYY-MM-DD', the day the goods were taken
  promisedDate: string; // 'YYYY-MM-DD', must be the same day or later
  note: string | null;
  signaturePath: string; // relative path of the saved signature PNG
  items: NewUtangItem[];
};

// An utang together with its item rows (for the entry details screen).
export type UtangWithItems = Utang & { items: UtangItem[] };

function checkNewUtang(input: NewUtang): void {
  if (input.items.length === 0) {
    throw new Error('Add at least one item.');
  }
  for (const item of input.items) {
    if (item.itemName.trim() === '') {
      throw new Error('Every item needs a name.');
    }
    if (!isPositiveWholeNumber(item.quantity)) {
      throw new Error('Quantity must be more than 0.');
    }
    if (!isPositiveWholeNumber(item.unitPriceCents)) {
      throw new Error('Price must be more than 0.');
    }
  }
  if (!isValidISODate(input.date) || !isValidISODate(input.promisedDate)) {
    throw new Error('Dates must be real dates.');
  }
  // 'YYYY-MM-DD' strings compare correctly as text.
  if (input.promisedDate < input.date) {
    throw new Error('The promised date cannot be in the past.');
  }
  if (input.signaturePath.trim() === '') {
    throw new Error('The customer must sign first.');
  }
}

// Saves a new utang and its items. Returns the new utang's id.
export async function insertUtang(db: SQLiteDatabase, input: NewUtang): Promise<number> {
  checkNewUtang(input);

  // The total is calculated from the items here, so it can never disagree
  // with them.
  const totalCents = itemsTotalCents(input.items);
  const note = input.note?.trim() ? input.note.trim() : null;

  let utangId = 0;
  // Transaction: the utang row and ALL its item rows are saved together,
  // or nothing is saved if anything fails.
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO utang (customer_id, date, promised_date, total_cents, note, signature_path, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        input.customerId,
        input.date,
        input.promisedDate,
        totalCents,
        note,
        input.signaturePath,
        nowTimestamp(),
      ],
    );
    utangId = result.lastInsertRowId;

    for (const item of input.items) {
      await db.runAsync(
        'INSERT INTO utang_item (utang_id, item_name, quantity, unit_price_cents) VALUES (?, ?, ?, ?);',
        [utangId, item.itemName.trim(), item.quantity, item.unitPriceCents],
      );
    }
  });
  return utangId;
}

// All utang of one customer, newest first.
export async function listUtangForCustomer(
  db: SQLiteDatabase,
  customerId: number,
): Promise<Utang[]> {
  return db.getAllAsync<Utang>(
    'SELECT * FROM utang WHERE customer_id = ? ORDER BY date DESC, id DESC;',
    [customerId],
  );
}

// One utang with its items, or null if it doesn't exist.
export async function getUtangWithItems(
  db: SQLiteDatabase,
  id: number,
): Promise<UtangWithItems | null> {
  const utang = await db.getFirstAsync<Utang>('SELECT * FROM utang WHERE id = ?;', [id]);
  if (!utang) {
    return null;
  }
  const items = await db.getAllAsync<UtangItem>(
    'SELECT * FROM utang_item WHERE utang_id = ? ORDER BY id;',
    [id],
  );
  return { ...utang, items };
}
