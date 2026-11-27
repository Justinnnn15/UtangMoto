// backupFormat.ts — what a backup file looks like, and how we check one
// before restoring it. No database or file code here, so it can be tested.
//
// A backup is ONE JSON file (no zip) with every row of every table, plus
// every photo and signature written as base64 text:
// {
//   "app": "UtangMoto", "backupVersion": 1, "schemaVersion": 1,
//   "createdAt": "2026-11-27T02:15:00.000Z",
//   "tables": { "owner": [...], "customer": [...], "utang": [...],
//               "utang_item": [...], "payment": [...], "correction": [...] },
//   "files": { "photos/1732...jpg": "<base64>", "signatures/utang-...png": "<base64>" }
// }

import type { Correction, Customer, Owner, Payment, Utang, UtangItem } from '@/db/types';

export const BACKUP_APP = 'UtangMoto';
export const BACKUP_VERSION = 1;

export type BackupTables = {
  owner: Owner[];
  customer: Customer[];
  utang: Utang[];
  utang_item: UtangItem[];
  payment: Payment[];
  correction: Correction[];
};

export type BackupData = {
  app: typeof BACKUP_APP;
  backupVersion: number;
  schemaVersion: number;
  createdAt: string;
  tables: BackupTables;
  files: Record<string, string>; // relative path -> base64 contents
};

// The tables, parents before children. Restore inserts in this order (a
// child row needs its parent to exist) and deletes in the reverse order.
export const TABLE_ORDER: (keyof BackupTables)[] = [
  'owner',
  'customer',
  'utang',
  'utang_item',
  'payment',
  'correction',
];

// The exact columns of each table. Restore only ever writes these names,
// so a damaged or tampered backup file can't sneak other SQL in.
export const COLUMNS: Record<keyof BackupTables, string[]> = {
  // recovery_* were added in schema version 2. In a version-1 backup they
  // are missing and become NULL (no recovery code yet).
  owner: ['id', 'store_name', 'username', 'password_hash', 'salt', 'created_at', 'recovery_code_hash', 'recovery_salt'],
  customer: ['id', 'name', 'address', 'photo_path', 'created_at'],
  utang: ['id', 'customer_id', 'date', 'promised_date', 'total_cents', 'note', 'signature_path', 'created_at'],
  utang_item: ['id', 'utang_id', 'item_name', 'quantity', 'unit_price_cents'],
  payment: ['id', 'customer_id', 'date', 'amount_cents', 'note', 'signature_path', 'created_at'],
  correction: ['id', 'customer_id', 'amount_cents', 'reason', 'created_at'],
};

// 'INSERT INTO customer (id, name, ...) VALUES (?, ?, ...);'
export function insertSql(table: keyof BackupTables): string {
  const columns = COLUMNS[table];
  return `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')});`;
}

// The row's values in COLUMNS order. Anything that isn't text or a number
// (missing, an object, ...) becomes NULL.
export function rowValues(table: keyof BackupTables, row: Record<string, unknown>): (string | number | null)[] {
  return COLUMNS[table].map((column) => {
    const value = row[column];
    return typeof value === 'string' || typeof value === 'number' ? value : null;
  });
}

export function buildBackup(
  tables: BackupTables,
  files: Record<string, string>,
  schemaVersion: number,
  createdAt: string,
): BackupData {
  return {
    app: BACKUP_APP,
    backupVersion: BACKUP_VERSION,
    schemaVersion,
    createdAt,
    tables,
    files,
  };
}

// Every relative path the rows point to (photos and signatures).
export function referencedFiles(tables: BackupTables): string[] {
  const paths = [
    ...tables.customer.map((row) => row.photo_path),
    ...tables.utang.map((row) => row.signature_path),
    ...tables.payment.map((row) => row.signature_path),
  ];
  return paths.filter((path): path is string => typeof path === 'string' && path !== '');
}

// A safe file path: inside photos/ or signatures/, a plain file name, no
// "../" tricks. A backup file comes from outside the app, so we never write
// to a path we haven't checked.
export function isSafeFilePath(path: string): boolean {
  return /^(photos|signatures)\/[A-Za-z0-9._-]+$/.test(path) && !path.includes('..');
}

export type BackupCheck = { ok: true; backup: BackupData } | { ok: false; error: string };

// Checks a parsed backup file BEFORE anything is changed. If it fails, the
// current data is not touched at all.
export function validateBackup(data: unknown, appSchemaVersion: number): BackupCheck {
  const fail = (error: string): BackupCheck => ({ ok: false, error });

  if (typeof data !== 'object' || data === null) {
    return fail('This file is not an UtangMoto backup.');
  }
  const backup = data as Partial<BackupData>;
  if (backup.app !== BACKUP_APP) {
    return fail('This file is not an UtangMoto backup.');
  }
  if (backup.backupVersion !== BACKUP_VERSION) {
    return fail('This backup was made by a different version of UtangMoto.');
  }
  if (typeof backup.schemaVersion !== 'number' || !Number.isInteger(backup.schemaVersion)) {
    return fail('This backup file is damaged.');
  }
  if (backup.schemaVersion > appSchemaVersion) {
    return fail('This backup is from a newer version of UtangMoto. Update the app first.');
  }
  if (typeof backup.createdAt !== 'string') {
    return fail('This backup file is damaged.');
  }

  const tables = backup.tables as Partial<BackupTables> | undefined;
  if (typeof tables !== 'object' || tables === null) {
    return fail('This backup file is damaged.');
  }
  for (const name of TABLE_ORDER) {
    if (!Array.isArray(tables[name])) {
      return fail('This backup file is damaged.');
    }
  }
  if (tables.owner!.length !== 1) {
    return fail('This backup must contain exactly one owner account.');
  }

  const files = backup.files;
  if (typeof files !== 'object' || files === null || Array.isArray(files)) {
    return fail('This backup file is damaged.');
  }
  for (const [path, contents] of Object.entries(files)) {
    if (!isSafeFilePath(path) || typeof contents !== 'string') {
      return fail('This backup file is damaged.');
    }
  }
  // Every photo or signature a row points to must also be a safe path.
  for (const path of referencedFiles(tables as BackupTables)) {
    if (!isSafeFilePath(path)) {
      return fail('This backup file is damaged.');
    }
  }

  return { ok: true, backup: backup as BackupData };
}

// Short description for the "are you sure?" pop-up.
export function describeBackup(backup: BackupData): string {
  const t = backup.tables;
  return `${t.customer.length} customers, ${t.utang.length} utang, ${t.payment.length} payments, ${t.correction.length} corrections`;
}
