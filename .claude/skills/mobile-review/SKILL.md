---
name: mobile-review
description: Review checklist for UtangMoto - money and data safety (centavos, locked signed entries, corrections, backup/restore), the CLAUDE.md business rules and validation, login and privacy, responsive layout (360 dp to tablet, landscape, large fonts, 48 dp targets), accessibility, and whether the code is simple enough for a student to explain. Use when reviewing a change, finishing a milestone, or when asked to check quality, layout or accessibility.
---

# Review checklist (UtangMoto)

Check the change against `CLAUDE.md` and the sections below that apply. Report each problem with `file:line`, what goes wrong for the store owner, and a fix. Put the most severe first: **lost or wrong money/data > crash > privacy/login > layout or accessibility blocker > code clarity > polish**.

## 1. Money and data safety
- [ ] Amounts are integer centavos everywhere. No floats in money math. Display goes only through `formatPeso` / `MoneyText`.
- [ ] Balance is calculated, never stored. Overdue follows the rule in `CLAUDE.md` (a fully paid customer is never overdue).
- [ ] There's no code path that edits or deletes a signed utang, utang item or payment. Corrections need the owner password and a reason.
- [ ] A customer with a balance > 0 can't be deleted.
- [ ] SQL is only in `src/db/`, always uses `?` parameters, and multi-row saves are in a transaction.
- [ ] Schema changes are a new migration. Migration 1 wasn't edited after it ran on the phone.
- [ ] Photo and signature files are written before the row that points to them, use relative paths, and are deleted when their row's customer is deleted.
- [ ] Backup is one JSON file with all six tables and every referenced file as base64. Restore validates first, makes a safety backup, and replaces rows in a single transaction. **No zip library or other non-Expo-Go package.**

## 2. Validation (from the brief)
- [ ] Empty required fields, quantity or price ≤ 0, a payment ≤ 0 or above the balance, and a past promised date each show a red message under the field and block Save.
- [ ] Unique username, password ≥ 6 characters, confirm password matches.
- [ ] Save is disabled until there's a signature on New utang and Record payment.

## 3. Login and privacy
- [ ] No customer screen renders without a session. Log out clears it.
- [ ] Only the salted SHA-256 hash is stored. No password in logs, state dumps or the session value.
- [ ] No network calls, analytics or new permissions. The camera permission has a clear reason text.
- [ ] Test data is made up.

## 4. Responsive layout (required by the brief)
- [ ] Every screen is wrapped in a safe-area view (from `react-native-safe-area-context`).
- [ ] No fixed pixel widths on containers. Flexbox and percentages only.
- [ ] No horizontal scrolling at 360 dp, on large phones or tablets, in portrait or landscape.
- [ ] ≥ 600 dp wide: the customer list shows 2 columns. The signature pad fills the width and is taller in landscape.
- [ ] Lists use `FlatList`. Forms scroll and use `KeyboardAvoidingView`, and the focused field and Save button stay visible with the keyboard open.
- [ ] Nothing breaks or gets cut off at the largest system font size. Font scaling isn't disabled.

## 5. Accessibility
- [ ] Tap targets are ≥ 48 dp, including the floating + button, sort options, Clear on the signature pad and icon buttons.
- [ ] Every `Pressable` has `accessibilityRole="button"` and an `accessibilityLabel` (icon-only buttons especially). Inputs have labels.
- [ ] Disabled Save is announced (`accessibilityState={{ disabled: true }}`).
- [ ] Red is never the only signal: the "Overdue" tag has text, and error messages are text.
- [ ] Text contrast is readable (at least 4.5:1), including white text on the red tag.

## 6. Android behavior
- [ ] The back button behaves on every screen. Leaving a form with unsaved input asks first.
- [ ] Permission denied, picker cancelled and share cancelled are all handled without crashing.
- [ ] Data and login survive closing and reopening the app.

## 7. Code a student can explain
- [ ] Small components and functions. Typed rows (`src/db/types.ts`), with no `any`.
- [ ] Short comments on non-obvious logic (overdue, centavo parsing, restore order).
- [ ] No libraries or features beyond `CLAUDE.md` unless the student agreed.
- [ ] `npm test` and `npx tsc --noEmit` pass. The milestone ends with a clear commit message.
