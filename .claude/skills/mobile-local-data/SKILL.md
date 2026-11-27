---
name: mobile-local-data
description: UtangMoto's on-device data - the expo-sqlite schema (owner, customer, utang, utang_item, payment, correction), migrations and query functions in src/db, balance and overdue calculations, money in centavos, owner sign-up/login with expo-crypto and expo-secure-store, customer photos with expo-image-picker, signature PNG files, and backup/restore as one JSON file. Use whenever code reads or writes data, changes the schema, stores a photo or signature, handles the password or session, or touches backup/restore.
---

# Local data, auth and device features (UtangMoto)

The brief is in `CLAUDE.md`. If this skill and the brief disagree, the brief wins. There is **no server and no cloud**: the SQLite database and the files in the app's document directory are the store owner's only copy of the utang records. A bug here loses records that can't be recovered.

Everything here must work in **Expo Go on Android**. Allowed packages are exactly the ones in the brief: `expo-sqlite`, `expo-file-system`, `expo-image-picker`, `react-native-signature-canvas` + `react-native-webview`, `expo-crypto`, `expo-secure-store`, `expo-sharing`, `expo-document-picker`. **No zip libraries and no other native modules.** Install with `npx expo install`.

`expo-file-system`: recent SDKs use the `File` / `Directory` / `Paths` classes, and the older functions live at `expo-file-system/legacy`. Check which one the installed SDK documents, use it everywhere, and don't mix the two.

## Database (`src/db/`)
```
src/db/
  types.ts        one TypeScript type per table row (Owner, Customer, Utang, UtangItem, Payment, Correction)
  schema.ts       CREATE TABLE statements, exactly the data model in CLAUDE.md
  migrate.ts      runs migrations using PRAGMA user_version
  owner.ts  customers.ts  utang.ts  payments.ts  corrections.ts   query functions, one file per table
  backup.ts       export/import (below)
```
- Open the database once in `app/_layout.tsx` with `<SQLiteProvider databaseName="utangmoto.db" onInit={migrate}>`. Screens get it with `useSQLiteContext()` and pass it to query functions. **Screens never contain SQL.**
- At startup: `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`.
- Use the async API (`runAsync`, `getAllAsync`, `getFirstAsync`, `withTransactionAsync`). **Always use `?` parameters**, never string concatenation.
- Saving a new utang (one `utang` row plus its `utang_item` rows) goes in a single `withTransactionAsync`.
- **Migrations:** version 1 creates the schema from `CLAUDE.md`. Later changes are new, numbered steps that are never edited after they've run on the student's phone. Never `DROP` a table that holds data.

## Money and dates
- All amounts are **integer centavos** (`total_cents`, `amount_cents`, `unit_price_cents`). Line total = `quantity * unit_price_cents`. Grand total = the sum of the line totals. All of this is integer math.
- `src/lib/money.ts`: `parsePesoToCents("12.50") → 1250` (rejects more than 2 decimals and non-numbers) and `formatPeso(1250) → "₱12.50"`, with thousands separators.
- `src/lib/dates.ts`: `todayISO()` gives the **local** date as `YYYY-MM-DD`. Don't use `toISOString().slice(0,10)`: that's UTC, and the Philippines is UTC+8, so it shows yesterday's date before 8 am. `formatDate()` gives `Nov 27, 2026`. ISO date strings compare correctly as plain strings.

## Business rules (enforced in `src/db`, not only in the UI)
- **Balance** = Σ utang.total_cents + Σ correction.amount_cents − Σ payment.amount_cents. Calculate it in SQL with subqueries. **Never store it as a column.**
- **Overdue** (as written in the brief): balance > 0 and the earliest promised date among the customer's unpaid utang is before today. There are no per-utang payment links, so treat utang as paid oldest first: walk the customer's utang ordered by `date`, subtract the total payments + corrections, and the first utang not fully covered gives the earliest unpaid promised date. Put this in one commented function (`getCustomerStatus`) and unit-test it.
- **Signed entries are locked:** there are no update or delete query functions for `utang`, `utang_item` or `payment`. Fix mistakes with a `correction` row (amount may be negative; reason required) only after `verifyPassword()` succeeds.
- A payment must be > 0 and ≤ the current balance. Check this again in the query function before inserting.
- `deleteCustomer` refuses when the balance is > 0. When it does delete, it also removes the customer's photo and signature files.

## Owner account and session
- Sign-up creates the single `owner` row. Salt = `Crypto.getRandomBytes(16)` as hex. `password_hash = SHA-256(salt + password)` via `Crypto.digestStringAsync`. **Never store or log the plain password.**
- Login: look up the username, re-hash with the stored salt, and compare. On failure show one generic message ("Wrong username or password"); don't say which part was wrong.
- Session: after login, save the owner id in `expo-secure-store` (`SecureStore.setItemAsync('session', ...)`). Log out deletes it. The root layout checks it before showing any customer data.
- Change password: check the old password, then save a new salt and hash.

## Customer photos
- Two buttons: **Take photo** (`ImagePicker.launchCameraAsync`) and **Choose from gallery** (`launchImageLibraryAsync`). Ask permission when the button is tapped (`requestCameraPermissionsAsync`). If permission is denied, show a message explaining why it's needed; don't crash.
- Pass `quality: 0.5` and `allowsEditing: true, aspect: [1, 1]` so photos stay small. This matters because backups embed them.
- If the result isn't cancelled, **copy** the file to `<document dir>/photos/<customerId>-<timestamp>.jpg`. The picker's own copy lives in a cache that Android can clear.
- Store a **relative** path in `customer.photo_path` (`photos/12-1732700000000.jpg`). Turn it into a full URI with one helper (`fileUri(relativePath)`). The absolute document directory can be different on another phone, which breaks restore.
- When replacing a photo: save the new file, update the row, then delete the old file.

## Signatures
- `SignaturePad` wraps `react-native-signature-canvas`. Its `onOK` returns a `data:image/png;base64,...` string. Strip the prefix and write it as base64 to `<document dir>/signatures/<utang|payment>-<timestamp>.png`. Store the relative path in `signature_path`.
- Use `onEmpty` and `onBegin` to track whether something was drawn. Save stays disabled until it was. Provide a Clear button.
- Use a white pad background with dark ink, so the PNG is readable when shown later.
- Turn off scrolling on the parent `ScrollView` while signing, or the strokes get swallowed.
- Write the PNG file **before** inserting the row that points to it. If the insert fails, delete the file.

## Backup and restore: one JSON file
No zip. A backup is a single `utangmoto-backup-YYYY-MM-DD.json`:
```json
{
  "app": "UtangMoto",
  "backupVersion": 1,
  "schemaVersion": 1,
  "createdAt": "2026-11-27T10:15:00+08:00",
  "tables": {
    "owner": [ ... ], "customer": [ ... ], "utang": [ ... ],
    "utang_item": [ ... ], "payment": [ ... ], "correction": [ ... ]
  },
  "files": {
    "photos/12-1732700000000.jpg": "<base64>",
    "signatures/utang-1732700000000.png": "<base64>"
  }
}
```
- `tables` holds every row of every table, with ids kept as they are. `files` maps each relative path stored in `photo_path` / `signature_path` to that file's base64 content. A missing file is skipped and counted in a warning; it doesn't stop the backup.
- The owner row (hash + salt, never a plain password) is included so the owner can log in after restoring on a new phone.

**Back up (Settings → Back up data)**
1. Read all tables with `getAllAsync` and read each referenced file as base64.
2. Write the JSON to the cache directory, then `Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Save UtangMoto backup' })` so the owner can save it to Drive, Files or a chat.
3. Tell the owner the file contains customers' names, addresses, photos and signatures and **is not encrypted**, so they should keep it private.

**Restore (Settings → Restore from backup)**
1. `DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true })`, then read the text and `JSON.parse` it inside `try/catch`.
2. **Validate before touching anything:** `app === "UtangMoto"`; `backupVersion` is known; `schemaVersion` ≤ the app's current version (refuse newer backups and say why); every table is an array; there's exactly one owner. If anything fails, show a red error and change nothing.
3. Show a confirmation screen: "This replaces all current data with the backup from <date>." The owner re-enters their password.
4. Make an automatic safety backup of the current data to the document directory first.
5. Write the backup's files into `photos/` and `signatures/`.
6. In one `withExclusiveTransactionAsync`: delete all rows from child tables to parent tables (`utang_item`, `utang`, `payment`, `correction`, `customer`, `owner`), then insert every backup row with its original id, parent tables first. If any insert throws, the transaction rolls back and the old data stays.
7. After the commit: run `migrate` (in case the backup came from an older schema), delete photo/signature files that no row points to, clear the session, and send the owner to login.

Large stores make large backups (base64 adds about 33% on top of each image). Show an activity indicator while backing up or restoring, and keep `quality: 0.5` on photos.

## Privacy
- No network calls, no analytics, no logging of names, addresses or passwords.
- Test only with made-up customers and photos.
