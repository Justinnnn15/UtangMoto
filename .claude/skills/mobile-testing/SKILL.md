---
name: mobile-testing
description: Test UtangMoto - Jest unit tests for money, dates, balance, overdue and validation helpers, React Native Testing Library component tests, backup JSON round-trip tests, and the manual milestone check on an Android phone with Expo Go. Use when adding or changing a feature, fixing a bug, finishing a milestone, or when asked to test or verify something.
---

# Testing (UtangMoto)

Keep tests few, clear and easy for a student to explain. Test the logic that can lose or miscount money first.

## Tools
- **Jest** with the `jest-expo` preset, plus **@testing-library/react-native**. Install both as dev dependencies (`npx expo install jest-expo jest @testing-library/react-native -- --save-dev`). Add `"test": "jest"` to `package.json`.
- Run with `npm test`. Type-check with `npx tsc --noEmit`.
- No end-to-end framework. The student checks each milestone by hand in Expo Go (below).

## What to test first (pure functions, no mocks)
| File | Must cover |
|---|---|
| `src/lib/money.ts` | `parsePesoToCents`: `"12.5"`→1250, `"0.10"`→10, `"1,250.00"` handling, rejects `"abc"`, `"-1"` and 3 decimals. `formatPeso`: 0, 5, 125000 → `₱1,250.00` |
| `src/lib/dates.ts` | `todayISO` uses the local date (mock the clock at 07:00 Manila time); `formatDate("2026-11-27")` → `Nov 27, 2026` |
| balance / overdue logic | No entries → 0, not overdue. Utang + partial payment. A negative correction. Fully paid with a past promised date → **not** overdue. Two utang where the oldest is paid → uses the second one's promised date. A promised date of today → not overdue |
| validation functions | Each rule in `CLAUDE.md`: empty name, quantity 0, payment above balance, past promised date, password < 6, confirm mismatch |
| `src/lib/auth.ts` | Same password + salt → same hash. Different salt → different hash. The hash never equals the password |

Keep the balance/overdue logic as a pure function that takes rows (`computeStatus(utangRows, paymentRows, correctionRows, today)`) so it can be tested without SQLite. The `src/db` query function loads the rows and calls it.

## Backup round trip
Put the JSON building and checking in pure functions too: `buildBackup(tables, files)` and `validateBackup(json)`. Test:
- A built backup passes `validateBackup`, and parsing it gives back the same rows and files.
- It rejects: wrong `app`, a newer `schemaVersion`, a missing table, zero or two owners, and invalid JSON.

## Component tests
- Render with RNTL and query like a user: `getByRole('button', { name: 'Save' })`, `getByText`, `getByLabelText`.
- Worth testing: `FormField` shows the red error; the New utang total updates when quantity or price changes; Save is disabled until there's a signature (mock `SignaturePad`); `MoneyText` formatting.
- Mock native modules in `jest.setup.ts`: `expo-sqlite`, `expo-image-picker`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-secure-store` and `react-native-signature-canvas`.

## Manual check at the end of each milestone (Expo Go on Android)
Use made-up customers and photos only.
1. `npx expo start`, then scan the QR code with Expo Go.
2. Go through the milestone's screens, including the error cases (empty fields, a payment above the balance, a past date).
3. Rotate to landscape. Set the phone's font size to the largest. Check that nothing is cut off and there's no sideways scrolling.
4. Close and reopen the app: data is still there and the login state is remembered.
5. From milestone 9 on: back up, add a test customer, restore, and check that the test customer is gone and the old photos and signatures show.

## Rules
- Bug fix: add a test that fails, then fix the bug.
- A milestone is done only when `npm test` and `npx tsc --noEmit` pass and the student confirms the manual check. Report failures with their output.
- Never delete or `.skip` a failing test to make it pass.
