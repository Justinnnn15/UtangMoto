// schema.ts — the list of database migrations.
//
// A migration is a set of SQL statements that changes the database.
// Migration 1 creates all the tables from the data model in CLAUDE.md.
// Later changes (a new column, a new table) are added as migration 2, 3, ...
// at the end of the list.
//
// RULE: never edit a migration after it has run on a phone. The phone
// already has that version, so the edit would never run there. Add a new
// migration instead.

export type Migration = {
  version: number;
  sql: string;
};

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
      -- Only one owner (the store owner) ever exists. COLLATE NOCASE makes
      -- "Aling Nena" and "aling nena" count as the same username.
      CREATE TABLE owner (
        id            INTEGER PRIMARY KEY,
        store_name    TEXT NOT NULL,
        username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        salt          TEXT NOT NULL,
        created_at    TEXT NOT NULL
      );

      CREATE TABLE customer (
        id         INTEGER PRIMARY KEY,
        name       TEXT NOT NULL,
        address    TEXT NOT NULL,
        photo_path TEXT,
        created_at TEXT NOT NULL
      );

      -- ON DELETE CASCADE: when a customer is deleted (only allowed when
      -- their balance is zero), their utang, payments and corrections go too.
      CREATE TABLE utang (
        id             INTEGER PRIMARY KEY,
        customer_id    INTEGER NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
        date           TEXT NOT NULL,
        promised_date  TEXT NOT NULL,
        total_cents    INTEGER NOT NULL CHECK (total_cents > 0),
        note           TEXT,
        signature_path TEXT NOT NULL,
        created_at     TEXT NOT NULL
      );

      CREATE TABLE utang_item (
        id               INTEGER PRIMARY KEY,
        utang_id         INTEGER NOT NULL REFERENCES utang(id) ON DELETE CASCADE,
        item_name        TEXT NOT NULL,
        quantity         INTEGER NOT NULL CHECK (quantity > 0),
        unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents > 0)
      );

      CREATE TABLE payment (
        id             INTEGER PRIMARY KEY,
        customer_id    INTEGER NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
        date           TEXT NOT NULL,
        amount_cents   INTEGER NOT NULL CHECK (amount_cents > 0),
        note           TEXT,
        signature_path TEXT NOT NULL,
        created_at     TEXT NOT NULL
      );

      CREATE TABLE correction (
        id           INTEGER PRIMARY KEY,
        customer_id  INTEGER NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
        amount_cents INTEGER NOT NULL CHECK (amount_cents <> 0),
        reason       TEXT NOT NULL CHECK (length(trim(reason)) > 0),
        created_at   TEXT NOT NULL
      );

      -- Indexes make "find all rows for this customer" fast.
      CREATE INDEX idx_utang_customer      ON utang(customer_id);
      CREATE INDEX idx_utang_item_utang    ON utang_item(utang_id);
      CREATE INDEX idx_payment_customer    ON payment(customer_id);
      CREATE INDEX idx_correction_customer ON correction(customer_id);

      -- Signed entries are locked (business rule in CLAUDE.md). The app has
      -- no edit functions for them, and these triggers make the database
      -- itself refuse any UPDATE, so a bug can't change a signed record.
      CREATE TRIGGER utang_locked BEFORE UPDATE ON utang
      BEGIN SELECT RAISE(ABORT, 'Signed utang cannot be edited'); END;

      CREATE TRIGGER utang_item_locked BEFORE UPDATE ON utang_item
      BEGIN SELECT RAISE(ABORT, 'Signed utang cannot be edited'); END;

      CREATE TRIGGER payment_locked BEFORE UPDATE ON payment
      BEGIN SELECT RAISE(ABORT, 'Signed payments cannot be edited'); END;
    `,
  },
  {
    // Forgot-password support: a one-time recovery code, stored only as a
    // salted hash, the same way as the password. NULL for accounts made
    // before this version until the owner makes a code in Settings.
    version: 2,
    sql: `
      ALTER TABLE owner ADD COLUMN recovery_code_hash TEXT;
      ALTER TABLE owner ADD COLUMN recovery_salt TEXT;
    `,
  },
];

// The newest version. migrate() brings every phone up to this number.
export const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;
