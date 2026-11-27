// backup.ts — backing up all data to one JSON file, and restoring it.
// The format and the checks are in src/lib/backupFormat.ts.

import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  buildBackup,
  insertSql,
  referencedFiles,
  rowValues,
  TABLE_ORDER,
  type BackupData,
  type BackupTables,
} from '@/lib/backupFormat';
import { nowTimestamp, todayISO } from '@/lib/dates';
import { deleteFile } from '@/lib/files';
import { getSchemaVersion } from './migrate';

function fileAt(relativePath: string): File {
  return new File(Paths.document, ...relativePath.split('/'));
}

// Reads every row and every photo/signature into one backup object.
// Returns it plus how many files were missing (skipped, not fatal).
export async function createBackupData(
  db: SQLiteDatabase,
): Promise<{ backup: BackupData; missingFiles: number }> {
  const tables = {} as BackupTables;
  for (const name of TABLE_ORDER) {
    // The table name comes from our own fixed list, never from the user.
    (tables as Record<string, unknown[]>)[name] = await db.getAllAsync(
      `SELECT * FROM ${name} ORDER BY id;`,
    );
  }

  const files: Record<string, string> = {};
  let missingFiles = 0;
  for (const path of new Set(referencedFiles(tables))) {
    const file = fileAt(path);
    if (file.exists) {
      files[path] = await file.base64();
    } else {
      missingFiles += 1;
    }
  }

  const backup = buildBackup(tables, files, await getSchemaVersion(db), nowTimestamp());
  return { backup, missingFiles };
}

// Writes a backup object to a JSON file and returns the file's URI.
async function writeBackupFile(backup: BackupData, folder: Directory, name: string): Promise<string> {
  if (!folder.exists) {
    folder.create({ intermediates: true });
  }
  const file = new File(folder, name);
  if (file.exists) {
    file.delete();
  }
  file.create();
  await file.write(JSON.stringify(backup));
  return file.uri;
}

// Makes the backup file for the owner to share/save somewhere safe.
// It goes in the cache folder; the share sheet copies it where they choose.
export async function exportBackup(db: SQLiteDatabase): Promise<{ uri: string; missingFiles: number }> {
  const { backup, missingFiles } = await createBackupData(db);
  const uri = await writeBackupFile(backup, Paths.cache, `utangmoto-backup-${todayISO()}.json`);
  return { uri, missingFiles };
}

// Reads a backup file the owner picked (a URI from the document picker).
export async function readBackupFile(uri: string): Promise<unknown> {
  const text = await new File(uri).text();
  return JSON.parse(text); // throws for a file that isn't JSON
}

// Replaces ALL current data with a checked backup (see validateBackup).
// Order matters, so a failure never leaves half-restored data:
//   1. Save a safety copy of the current data inside the app folder.
//   2. Write the backup's photos and signatures into the app folder.
//   3. In ONE transaction: delete every row, insert every backup row.
//      If anything fails, SQLite undoes the whole transaction.
//   4. Delete photo/signature files that no row points to any more.
export async function restoreBackup(db: SQLiteDatabase, backup: BackupData): Promise<void> {
  // 1. Safety copy (overwritten each time), in case the wrong file was chosen.
  const { backup: current } = await createBackupData(db);
  await writeBackupFile(current, new Directory(Paths.document, 'backups'), 'before-last-restore.json');

  // 2. Files first, so rows never point at missing files.
  for (const [path, base64] of Object.entries(backup.files)) {
    const folder = new Directory(Paths.document, path.split('/')[0]);
    if (!folder.exists) {
      folder.create({ intermediates: true });
    }
    const file = fileAt(path);
    if (file.exists) {
      file.delete();
    }
    file.create();
    await file.write(base64, { encoding: 'base64' });
  }

  try {
    // 3. Replace every row.
    await db.withTransactionAsync(async () => {
      // Children first, so no row is left pointing at a deleted parent.
      for (const name of [...TABLE_ORDER].reverse()) {
        await db.runAsync(`DELETE FROM ${name};`);
      }
      // Parents first, so every child's parent already exists.
      for (const name of TABLE_ORDER) {
        const sql = insertSql(name);
        for (const row of backup.tables[name] as unknown as Record<string, unknown>[]) {
          // The table's rules (NOT NULL, CHECK, foreign keys) reject bad
          // rows, and then the whole restore is undone.
          await db.runAsync(sql, rowValues(name, row));
        }
      }
    });
  } finally {
    // 4. Runs after success AND after failure: either way, remove files
    //    no row uses (old ones after success, unused new ones after failure).
    await deleteUnusedFiles(db);
  }
}

// Deletes files in photos/ and signatures/ that no database row points to.
export async function deleteUnusedFiles(db: SQLiteDatabase): Promise<void> {
  const rows = await db.getAllAsync<{ path: string | null }>(
    `SELECT photo_path AS path FROM customer
     UNION SELECT signature_path FROM utang
     UNION SELECT signature_path FROM payment;`,
  );
  const used = new Set(rows.map((row) => row.path).filter(Boolean));

  for (const folderName of ['photos', 'signatures']) {
    const folder = new Directory(Paths.document, folderName);
    if (!folder.exists) {
      continue;
    }
    for (const item of folder.list()) {
      const path = `${folderName}/${item.name}`;
      if (item instanceof File && !used.has(path)) {
        deleteFile(path);
      }
    }
  }
}
