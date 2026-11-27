// migrate.ts — prepares the database every time the app starts.
// It is passed to <SQLiteProvider onInit={migrate}> in app/_layout.tsx, so
// no screen opens until the database is ready.

import type { SQLiteDatabase } from 'expo-sqlite';

import { LATEST_VERSION, MIGRATIONS } from './schema';

export async function migrate(db: SQLiteDatabase): Promise<void> {
  // WAL mode makes writes faster and safer. It is saved in the database file.
  await db.execAsync('PRAGMA journal_mode = WAL;');

  // SQLite does NOT check foreign keys unless this is turned on, and the
  // setting is forgotten when the app closes, so it runs on every start.
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const currentVersion = await getSchemaVersion(db);

  if (currentVersion > LATEST_VERSION) {
    // The database came from a newer version of the app (for example a
    // restored backup). Stop instead of guessing, so no data is damaged.
    throw new Error(
      `Database version ${currentVersion} is newer than this app supports (${LATEST_VERSION}).`,
    );
  }

  // Run each migration the phone hasn't had yet, in order.
  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) {
      continue;
    }
    // A transaction means all of the migration happens, or none of it:
    // a crash halfway through can't leave half-made tables.
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      // user_version is a number SQLite keeps in the file for us to use.
      // It records which migrations have already run.
      await db.execAsync(`PRAGMA user_version = ${migration.version};`);
    });
  }
}

// Reads which migration the database is at (0 = brand new, empty file).
export async function getSchemaVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  return row?.user_version ?? 0;
}
