# UtangMoto — Project Brief

UtangMoto is an Android mobile app for one sari-sari store owner to record customers who buy on credit (utang), what they took, what they paid, and when they promised to pay. It replaces the paper utang notebook. Customers never use the app; only the owner does.

This is a class project for Mobile Application Development. Keep the code simple, readable and well commented so a student can explain it.

## Tech stack

- Expo (React Native) with TypeScript, created with `npx create-expo-app@latest`. Use the latest stable Expo SDK; do not eject.
- Navigation: `expo-router` (file-based routes in `app/`).
- Storage: `expo-sqlite` (local database, works fully offline). No server, no cloud.
- Photos: `expo-image-picker` (camera or gallery). Copy the chosen image into the app's document directory with `expo-file-system` so it is not lost if the gallery photo is deleted.
- Signatures: `react-native-signature-canvas` (needs `react-native-webview`). Save each signature as a PNG file in the app's document directory and store its file path.
- Password and recovery code hashing: `expo-crypto` (SHA-256 with a random salt).
- Session: `expo-secure-store` (remember the logged-in state).
- Phone lock for Forgot password: `expo-local-authentication` (the phone's own fingerprint/face/PIN; works offline and in Expo Go).
- Icons: `@expo/vector-icons` (Ionicons). Copying the recovery code: `expo-clipboard`; sharing it: React Native's built-in `Share`.
- Backup/restore: `expo-file-system` + `expo-sharing` to export, `expo-document-picker` to import. A backup is ONE JSON file (no zip) with every table plus every photo and signature as base64, so it works in Expo Go.
- Dates: `@react-native-community/datetimepicker` (Android calendar pop-up).
- Everything must keep working in Expo Go: no packages that need a development build.
- Safe areas: `react-native-safe-area-context`.
- Build: EAS Build with an `apk` profile in `eas.json` (`"android": { "buildType": "apk" }`).

Install packages with `npx expo install <package>` so versions match the SDK.

## Screens

Sign up and Log in share one layout (`AuthLayout`): app icon, "UtangMoto", a short subtitle, the fields directly on the page (no card), the main button full-width below and secondary links under it. Every password field (including the password pop-ups) has an eye button to show/hide the password, labelled "Show password" / "Hide password" for screen readers; it starts hidden and goes back to hidden when the owner leaves the screen.

1. **Sign up** (shown ONLY on the very first launch, when no owner account exists; never again after that, not after logging out or restoring): store name, username, password, confirm password. Then the **recovery code** screen: a one-time 8-character code (e.g. `K7QM-3RXP`, no look-alike characters) shown large in two groups, with **Copy** and **Share** buttons and one plain explanation; the owner must tick "I have written down or saved my recovery code" before Continue logs them in. The same view (`RecoveryCodeView`) is used after Forgot password and in Settings → Recovery code. Going back without Continue asks "You haven't saved your new code. Leave anyway?"
2. **Log in**: username (already filled in, since there is only one account) and password. Wrong credentials show a red error and stay on the screen. No "Create account" link. A **Forgot password?** button opens a screen where the owner types a new password twice and proves it is them with the **phone lock** (main way, shown when the phone has a screen lock) or their **recovery code** ("Use recovery code instead"; the only way on phones without a lock). Either way a new recovery code replaces the old one and is shown next (same recovery code screen). Works with no internet.
3. **Customers (Home)**: a plain list of customer rows with thin dividers (photo or initials, name on the left with a small red "Overdue" tag when overdue, balance right-aligned). Search by name. Sort by name, biggest balance, overdue first, or newest first; ties always fall back to name (A–Z). The sort applies to search results and stays chosen while the app is open. The list reloads and re-sorts every time the screen comes back into view; after adding a customer it scrolls to the new row and briefly highlights it. Floating + button to add a customer. Empty state message when there are no customers. Settings button in the header.
4. **Add / edit customer**: name (required), address (required), photo (optional: Take photo or Choose from gallery). Photo can also be added or changed later from the profile.
5. **Customer profile**, kept short so the log shows without scrolling:
   - Small header: photo on the left, name and address beside it.
   - The balance block between two thin rules: current balance (large), "Promised to pay by" date, red Overdue tag if late.
   - Two main buttons side by side (stacking when narrow): **New utang** (filled) and **Record payment** (outlined).
   - A **⋮** menu at the top right with **Edit customer**, **Add correction** and **Delete customer**. Delete is turned off (with the reason) unless the balance is ₱0.00, and asks for the owner password.
   - The log of all utang, payments and corrections, newest first, each with date and amount; tapping an utang or payment opens its details (items, signature image).
6. **New utang**: add item rows (item name, quantity, unit price); the app computes line totals and the grand total. Promised pay date (date picker, must be today or later). Optional note. Then a **signature step**: the customer signs on screen; Save is disabled until there is a signature. After saving, the entry is locked.
7. **Record payment**: amount (must be > 0 and not more than the current balance), date (defaults to today, no future dates), optional note, then customer signature. Save disabled until signed.
8. **Add correction**: add to or subtract from the balance, amount, required reason, then the owner password.
9. **Settings**: a simple menu where each item opens its own screen: **Store name**, **Change password**, **Backup & restore**, **Recovery code** (make a new code after entering the current password; the old one stops working), **Log out**.

New utang, Record payment and Add correction ask "Discard ...?" when the owner goes back with unsaved input.

## Business rules

- Balance = sum of utang totals + sum of corrections − sum of payments. Always calculated, never typed in or stored as a column.
- A customer is **overdue** when they have a balance > 0 and the earliest promised date among their unpaid utang is before today.
- Payments pay off the oldest utang first (used to find which utang are still unpaid).
- Signed utang and payment entries cannot be edited or deleted. To fix a mistake the owner adds a **correction** entry (positive or negative amount, required reason) after re-entering the owner password. Corrections show in the log. A correction cannot take the balance below ₱0.00.
- A customer with a balance > 0 cannot be deleted. Deleting (balance ₱0.00) needs the owner password and removes their whole log, photo and signatures.
- Money is shown in pesos with two decimals, e.g. ₱1,250.00. Store amounts as integers in centavos to avoid rounding errors.
- Dates are stored as ISO strings (`YYYY-MM-DD`) and shown as e.g. Nov 27, 2026.

## Data model (SQLite)

```
owner        (id INTEGER PK, store_name TEXT, username TEXT UNIQUE, password_hash TEXT, salt TEXT, created_at TEXT,
              recovery_code_hash TEXT NULL, recovery_salt TEXT NULL)   -- recovery_* added in migration 2
customer     (id INTEGER PK, name TEXT NOT NULL, address TEXT NOT NULL, photo_path TEXT NULL, created_at TEXT)
utang        (id INTEGER PK, customer_id INTEGER FK -> customer.id, date TEXT, promised_date TEXT,
              total_cents INTEGER, note TEXT NULL, signature_path TEXT, created_at TEXT)
utang_item   (id INTEGER PK, utang_id INTEGER FK -> utang.id, item_name TEXT, quantity INTEGER, unit_price_cents INTEGER)
payment      (id INTEGER PK, customer_id INTEGER FK -> customer.id, date TEXT, amount_cents INTEGER,
              note TEXT NULL, signature_path TEXT, created_at TEXT)
correction   (id INTEGER PK, customer_id INTEGER FK -> customer.id, amount_cents INTEGER, reason TEXT, created_at TEXT)
```

Relationships: one customer has many utang, payments and corrections; one utang has many utang_items. Put all SQL in `src/db/` (schema, migrations, and one file of query functions per table). Screens never write raw SQL.

Migrations are append-only (`src/db/schema.ts`, tracked with `PRAGMA user_version`): never edit one that has run on a phone; add a new one. Photo and signature paths are stored relative to the app's document directory (e.g. `photos/...jpg`).

## Validation

- Required fields left empty, a quantity or price of 0 or less, a payment above the balance, or a promised date in the past show a red error message under the field and block saving.
- Username must be unique; password at least 6 characters; confirm password must match.
- A recovery code has 8 letters/digits; case, spaces and the dash don't matter.

## Look (src/lib/theme.ts)

- A store owner's utang notebook, made digital: warm off-white paper, dark text, thin ruled lines between rows. No gradients, emojis, decorative icons or a card around every item.
- Green is the only accent color. Red is used only for Overdue and errors. Every text/background pair has a contrast of at least 4.5:1.
- Money uses tabular (fixed-width) digits (`MoneyText`, `moneyText`) so amounts line up; balances are the most important text on each screen.
- The customer log reads like notebook lines (date left, amount right). Utang and payment details look like a small paper receipt (`Receipt`: item lines, dashed divider, total, signature at the bottom).
- One spacing scale, one corner radius (`radius.box`), one main (filled) button per screen. Short, plain labels.
- Every button guards against double taps (`src/lib/tapGuards.ts`), so nothing is saved or opened twice.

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
- Never store the plain password or recovery code. Only their salted hashes. Backups include the hashes, never the plain values.
- The app has exactly one owner account; Sign up is only possible while none exists.
- Test only with made-up customers and photos.

## Project structure

```
app/                 expo-router screens
  _layout.tsx        root: safe areas, database, login state, which screens may open
  auth/              sign-up, login, forgot-password, recovery-code
  customers/         list, add, and [id]/ (profile, edit, utang/, payment/, correction/)
  settings/          menu (index) + store-name, password, backup, recovery-code
src/db/              schema, migrations, queries, backup/restore
src/components/      reusable UI (CustomerCard, MoneyText, SignaturePad, FormField, EmptyState, ...)
src/lib/             money, date, auth and validation helpers; authRoutes.ts holds the screen-access rules
assets/              icon and splash
```

`customers/` and `settings/` each have their own `_layout.tsx`, so one `Stack.Protected` entry in `app/_layout.tsx` protects every screen inside. Every screen outside those folders must be listed in a protected group in `app/_layout.tsx`.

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
- Run `npm test` (Jest unit tests for the logic in `src/lib/`) and `npx tsc --noEmit` before every commit.
