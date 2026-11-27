// Tests for the backup file format and the checks run before a restore.
// Run with: npm test

import {
  buildBackup,
  describeBackup,
  insertSql,
  isSafeFilePath,
  referencedFiles,
  rowValues,
  validateBackup,
  type BackupTables,
} from './backupFormat';

const T = '2026-11-27T02:00:00.000Z';

// A tiny made-up store: one owner, one customer with a photo, one utang
// with one item, one payment and one correction.
function sampleTables(): BackupTables {
  return {
    owner: [{ id: 1, store_name: 'Test Store', username: 'testowner', password_hash: 'h', salt: 's', created_at: T, recovery_code_hash: null, recovery_salt: null }],
    customer: [{ id: 1, name: 'Test Customer', address: 'Test St', photo_path: 'photos/1.jpg', created_at: T }],
    utang: [{
      id: 1, customer_id: 1, date: '2026-11-27', promised_date: '2026-12-01', total_cents: 5000,
      note: null, signature_path: 'signatures/utang-1.png', created_at: T,
    }],
    utang_item: [{ id: 1, utang_id: 1, item_name: 'Rice', quantity: 2, unit_price_cents: 2500 }],
    payment: [{
      id: 1, customer_id: 1, date: '2026-11-27', amount_cents: 1000, note: null,
      signature_path: 'signatures/payment-1.png', created_at: T,
    }],
    correction: [{ id: 1, customer_id: 1, amount_cents: -500, reason: 'Overcharged', created_at: T }],
  };
}

function sampleBackup() {
  const files = {
    'photos/1.jpg': 'AAAA',
    'signatures/utang-1.png': 'BBBB',
    'signatures/payment-1.png': 'CCCC',
  };
  return buildBackup(sampleTables(), files, 1, T);
}

describe('a good backup', () => {
  test('survives being saved as JSON text and read back', () => {
    const roundTrip = JSON.parse(JSON.stringify(sampleBackup()));
    const check = validateBackup(roundTrip, 1);
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.backup.tables).toEqual(sampleTables());
      expect(check.backup.files['photos/1.jpg']).toBe('AAAA');
    }
  });

  test('referencedFiles lists every photo and signature path', () => {
    expect(referencedFiles(sampleTables()).sort()).toEqual([
      'photos/1.jpg',
      'signatures/payment-1.png',
      'signatures/utang-1.png',
    ]);
  });

  test('describeBackup counts the records', () => {
    expect(describeBackup(sampleBackup())).toBe('1 customers, 1 utang, 1 payments, 1 corrections');
  });

  test('an older schema version is accepted', () => {
    expect(validateBackup(sampleBackup(), 2).ok).toBe(true);
  });
});

describe('a bad file is refused before anything changes', () => {
  const expectRefused = (data: unknown, appVersion = 1) => {
    const check = validateBackup(data, appVersion);
    expect(check.ok).toBe(false);
    return check.ok ? '' : check.error;
  };

  test('not an object, or some other app', () => {
    expectRefused(null);
    expectRefused('hello');
    expectRefused({ ...sampleBackup(), app: 'OtherApp' });
  });

  test('a backup from a NEWER app version', () => {
    expect(expectRefused({ ...sampleBackup(), schemaVersion: 2 }, 1)).toContain('newer');
  });

  test('a missing table', () => {
    const backup = sampleBackup() as unknown as { tables: Record<string, unknown> };
    delete backup.tables.payment;
    expectRefused(backup);
  });

  test('zero or two owners', () => {
    const none = sampleBackup();
    none.tables.owner = [];
    expectRefused(none);
    const two = sampleBackup();
    two.tables.owner = [...two.tables.owner, { ...two.tables.owner[0], id: 2 }];
    expectRefused(two);
  });

  test('a file path that tries to escape the app folder', () => {
    const sneaky = sampleBackup();
    sneaky.files['../../evil.sh'] = 'AAAA';
    expectRefused(sneaky);

    const sneakyRow = sampleBackup();
    sneakyRow.tables.customer[0].photo_path = 'photos/../../evil.jpg';
    expectRefused(sneakyRow);
  });
});

test('isSafeFilePath only allows plain names in photos/ and signatures/', () => {
  expect(isSafeFilePath('photos/1732-ab12.jpg')).toBe(true);
  expect(isSafeFilePath('signatures/utang-1732-ab12.png')).toBe(true);
  expect(isSafeFilePath('photos/../x.jpg')).toBe(false);
  expect(isSafeFilePath('other/x.jpg')).toBe(false);
  expect(isSafeFilePath('photos/sub/x.jpg')).toBe(false);
  expect(isSafeFilePath('/photos/x.jpg')).toBe(false);
});

test('insertSql writes only the known columns, as ? placeholders', () => {
  expect(insertSql('correction')).toBe(
    'INSERT INTO correction (id, customer_id, amount_cents, reason, created_at) VALUES (?, ?, ?, ?, ?);',
  );
});

test('rowValues keeps column order, ignores unknown keys, and turns odd values into NULL', () => {
  const row = { reason: 'Fix', id: 4, customer_id: 3, amount_cents: -500, created_at: T, sneaky: 'DROP TABLE owner' };
  expect(rowValues('correction', row)).toEqual([4, 3, -500, 'Fix', T]);
  expect(rowValues('correction', { id: 1, reason: { bad: true } })).toEqual([1, null, null, null, null]);
});

describe('recovery code in backups', () => {
  test('the owner row keeps its recovery code hash and salt', () => {
    const owner = { ...sampleTables().owner[0], recovery_code_hash: 'rh', recovery_salt: 'rs' };
    expect(insertSql('owner')).toContain('recovery_code_hash, recovery_salt');
    expect(rowValues('owner', owner).slice(-2)).toEqual(['rh', 'rs']);
  });

  test('a backup made before recovery codes existed (schema 1) still restores, with no code', () => {
    const oldOwner: Record<string, unknown> = { ...sampleTables().owner[0] };
    delete oldOwner.recovery_code_hash;
    delete oldOwner.recovery_salt;
    const oldBackup = { ...sampleBackup(), schemaVersion: 1 };
    oldBackup.tables.owner = [oldOwner as never];
    expect(validateBackup(oldBackup, 2).ok).toBe(true);
    expect(rowValues('owner', oldOwner).slice(-2)).toEqual([null, null]);
  });
});
