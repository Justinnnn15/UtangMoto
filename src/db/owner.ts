// owner.ts — queries for the owner table (the one store owner account).
// Passwords are hashed in src/lib/auth.ts (milestone 3) before they reach
// these functions. Nothing here ever sees a plain password.

import type { SQLiteDatabase } from 'expo-sqlite';

import { nowTimestamp } from '@/lib/dates';
import type { Owner } from './types';

// The owner account, or null if nobody has signed up yet.
// The app uses null to decide whether to show Sign up or Log in.
export async function getOwner(db: SQLiteDatabase): Promise<Owner | null> {
  return db.getFirstAsync<Owner>('SELECT * FROM owner ORDER BY id LIMIT 1;');
}

// Finds the owner by username (not case-sensitive), for logging in.
export async function getOwnerByUsername(
  db: SQLiteDatabase,
  username: string,
): Promise<Owner | null> {
  return db.getFirstAsync<Owner>('SELECT * FROM owner WHERE username = ?;', [username.trim()]);
}

export type NewOwner = {
  storeName: string;
  username: string;
  passwordHash: string;
  salt: string;
  recoveryCodeHash: string;
  recoverySalt: string;
};

// Creates the owner account during Sign up. Returns the new owner's id.
export async function insertOwner(db: SQLiteDatabase, input: NewOwner): Promise<number> {
  // The app is for ONE store owner, so a second account is refused.
  if (await getOwner(db)) {
    throw new Error('An owner account already exists.');
  }
  if (await getOwnerByUsername(db, input.username)) {
    throw new Error('That username is already taken.');
  }

  const result = await db.runAsync(
    `INSERT INTO owner (store_name, username, password_hash, salt, recovery_code_hash, recovery_salt, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      input.storeName.trim(),
      input.username.trim(),
      input.passwordHash,
      input.salt,
      input.recoveryCodeHash,
      input.recoverySalt,
      nowTimestamp(),
    ],
  );
  return result.lastInsertRowId;
}

// Saves a new recovery code hash and salt (the old code stops working).
export async function updateRecoveryCode(
  db: SQLiteDatabase,
  ownerId: number,
  recoveryCodeHash: string,
  recoverySalt: string,
): Promise<void> {
  await db.runAsync('UPDATE owner SET recovery_code_hash = ?, recovery_salt = ? WHERE id = ?;', [
    recoveryCodeHash,
    recoverySalt,
    ownerId,
  ]);
}

export async function updateStoreName(
  db: SQLiteDatabase,
  ownerId: number,
  storeName: string,
): Promise<void> {
  await db.runAsync('UPDATE owner SET store_name = ? WHERE id = ?;', [storeName.trim(), ownerId]);
}

// Saves a new password hash and a new salt (Settings → Change password).
export async function updatePassword(
  db: SQLiteDatabase,
  ownerId: number,
  passwordHash: string,
  salt: string,
): Promise<void> {
  await db.runAsync('UPDATE owner SET password_hash = ?, salt = ? WHERE id = ?;', [
    passwordHash,
    salt,
    ownerId,
  ]);
}
