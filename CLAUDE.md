# UtangMoto — Project Brief

UtangMoto is an Android mobile app for one sari-sari store owner to record customers who buy on credit (utang), what they took, what they paid, and when they promised to pay. It replaces the paper utang notebook. Customers never use the app; only the owner does.

This is a class project for Mobile Application Development. Keep the code simple, readable and well commented so a student can explain it.

## Tech stack

- Expo (React Native) with TypeScript, created with `npx create-expo-app@latest`. Use the latest stable Expo SDK; do not eject.
- Navigation: `expo-router` (file-based routes in `app/`).
- Storage: `expo-sqlite` (local database, works fully offline). No server, no cloud.
- Photos: `expo-image-picker` (camera or gallery). Copy the chosen image into the app's document directory with `expo-file-system` so it is not lost if the gallery photo is deleted.
- Signatures: `react-native-signature-canvas` (needs `react-native-webview`). Save each signature as a PNG file in the app's document directory and store its file path.
- Password hashing: `expo-crypto` (SHA-256 with a random salt).
- Session: `expo-secure-store` (remember the logged-in state).
- Backup/restore: `expo-file-system` + `expo-sharing` to export, `expo-document-picker` to import.
- Safe areas: `react-native-safe-area-context`.
- Build: EAS Build with an `apk` profile in `eas.json` (`"android": { "buildType": "apk" }`).

Install packages with `npx expo install <package>` so versions match the SDK.

## Screens

1. **Sign up** (shown only when no owner account exists): store name, username, password, confirm password.
2. **Log in**: username and password. Wrong credentials show a red error and stay on the screen.
3. **Customers (Home)**: list of customer cards (photo or initials, name, balance, red "Overdue" tag when overdue). Search by name. Sort by name, biggest balance, or overdue first. Floating + button to add a customer. Empty state message when there are no customers.
4. **Add / edit customer**: name (required), address (required), photo (optional: Take photo or Choose from gallery). Photo can also be added or changed later from the profile.
5. **Customer profile**: photo, name, address, current balance, nearest promised pay date. Below it, a log of all utang and payments, newest first, each with date and amount; tapping an entry opens its details (items, signature image). Buttons: **New utang** and **Record payment**.
6. **New utang**: add item rows (item name, quantity, unit price); the app computes line totals and the grand total. Promised pay date (date picker, must be today or later). Optional note. Then a **signature step**: the customer signs on screen; Save is disabled until there is a signature. After saving, the entry is locked.
7. **Record payment**: amount (must be > 0 and not more than the current balance), date (defaults to today), optional note, then customer signature. Save disabled until signed.
8. **Settings**: store name, change password, back up data, restore from backup, log out.

## Business rules

- Balance = sum of utang totals + sum of corrections − sum of payments. Always calculated, never typed in or stored as a column.
- A customer is **overdue** when they have a balance > 0 and the earliest promised date among their unpaid utang is before today.
- Signed utang and payment entries cannot be edited or deleted. To fix a mistake the owner adds a **correction** entry (positive or negative amount, required reason) after re-entering the owner password. Corrections show in the log.
- A customer with a balance > 0 cannot be deleted.
- Money is shown in pesos with two decimals, e.g. ₱1,250.00. Store amounts as integers in centavos to avoid rounding errors.
- Dates are stored as ISO strings (`YYYY-MM-DD`) and shown as e.g. Nov 27, 2026.

## Data model (SQLite)

```
owner        (id INTEGER PK, store_name TEXT, username TEXT UNIQUE, password_hash TEXT, salt TEXT, created_at TEXT)
customer     (id INTEGER PK, name TEXT NOT NULL, address TEXT NOT NULL, photo_path TEXT NULL, created_at TEXT)
utang        (id INTEGER PK, customer_id INTEGER FK -> customer.id, date TEXT, promised_date TEXT,
              total_cents INTEGER, note TEXT NULL, signature_path TEXT, created_at TEXT)
utang_item   (id INTEGER PK, utang_id INTEGER FK -> utang.id, item_name TEXT, quantity INTEGER, unit_price_cents INTEGER)
payment      (id INTEGER PK, customer_id INTEGER FK -> customer.id, date TEXT, amount_cents INTEGER,
              note TEXT NULL, signature_path TEXT, created_at TEXT)
correction   (id INTEGER PK, customer_id INTEGER FK -> customer.id, amount_cents INTEGER, reason TEXT, created_at TEXT)
```

Relationships: one customer has many utang, payments and corrections; one utang has many utang_items. Put all SQL in `src/db/` (schema, migrations, and one file of query functions per table). Screens never write raw SQL.

## Validation

- Required fields left empty, a quantity or price of 0 or less, a payment above the balance, or a promised date in the past show a red error message under the field and block saving.
- Username must be unique; password at least 6 characters; confirm password must match.

## Responsive layout (required)

- Layouts adapt automatically to the device. Use Flexbox and percentages; no fixed pixel widths for containers.
- Wrap every screen in a safe-area view so content avoids the notch, status bar and gesture bar.
- Long content scrolls (`FlatList` for lists, `ScrollView` for forms). Forms use `KeyboardAvoidingView` so focused fields stay visible.
- Text respects the system font size; layouts must not break at large font sizes.
- Use `useWindowDimensions`: on wide screens (≥ 600 dp) show the customer list in two columns; the signature pad fills the available width and is larger in landscape.
- Minimum tap target 48 dp. No horizontal scrolling on any screen from 360 dp phones to tablets, portrait and landscape.

## Privacy and security

- All data (names, addresses, photos, signatures) stays on the device. No analytics, no network calls.
- The app requires login before showing any customer data.
- Never store the plain password. Only the salted hash.
- Test only with made-up customers and photos.

## Project structure

```
app/                 expo-router screens (auth/, customers/, settings.tsx, _layout.tsx)
src/db/              schema, migrations, queries
src/components/      reusable UI (CustomerCard, MoneyText, SignaturePad, FormField, EmptyState)
src/lib/             money and date helpers, auth helpers
assets/              icon and splash
```

## Working style for Claude Code

- Build in small milestones and stop after each one so the student can run it on their phone with Expo Go and confirm before moving on:
  1. Project setup, navigation skeleton, theme, safe areas.
  2. Database schema and query functions.
  3. Sign up / Log in / Log out.
  4. Customers list + Add customer (with optional photo).
  5. Customer profile with log and balance.
  6. New utang with items and signature.
  7. Record payment with signature; corrections.
  8. Search, sort, overdue tag.
  9. Settings, backup and restore.
  10. Responsive checks on small phone, large phone and tablet sizes; APK build with EAS.
- Use TypeScript types for every table row. Keep components small. Add short comments explaining non-obvious logic.
- Do not add features that are not in this brief without asking.
- Commit after each milestone with a clear message.
