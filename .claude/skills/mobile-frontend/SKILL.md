---
name: mobile-frontend
description: Build screens, components, navigation, forms and responsive layouts for UtangMoto, the Android-only Expo (TypeScript, expo-router) utang notebook app. Use when creating or changing any UI - a screen or route, a component (CustomerCard, MoneyText, SignaturePad, FormField, EmptyState), a form and its validation errors, the customer list, search/sort, safe areas, keyboard handling, or tablet/landscape layout.
---

# Mobile frontend (UtangMoto)

The brief is in `CLAUDE.md`. If this skill and the brief disagree, the brief wins. This is a class project, so keep the code **simple, readable and commented** so a student can explain every line. Don't add libraries or features the brief doesn't list without asking.

## Stack and limits
- Expo (latest stable SDK), TypeScript, `expo-router`. **Android only**: no iOS-specific code or config.
- The student runs the app in **Expo Go** on an Android phone. Only use packages that work in Expo Go: everything in the brief's stack does. Never add a package that needs a development build or native code outside Expo Go.
- Install with `npx expo install <pkg>`. Check the SDK version in `package.json` before using an API and follow the docs for that version.

## Project layout (from the brief)
```
app/
  _layout.tsx          root: SafeAreaProvider, SQLiteProvider, auth gate
  auth/                sign-up.tsx, login.tsx
  customers/           index.tsx (home), new.tsx, [id]/index.tsx (profile),
                       [id]/edit.tsx, [id]/utang.tsx, [id]/payment.tsx, ...
  settings.tsx
src/components/        CustomerCard, MoneyText, SignaturePad, FormField, EmptyState
src/lib/               money.ts, dates.ts, auth.ts, theme.ts (colors, spacing, font sizes)
src/db/                all SQL (see the mobile-local-data skill)
```
- Route files stay thin: read params, call `src/db` query functions, render components.
- **Auth gate:** `app/_layout.tsx` sends the user to sign-up when there's no owner row, to login when there's no session, and only then to customers. No customer screen may render before login.

## Components
- Function components with hooks. One component per file. Type props with `type Props = {...}`. No `any`.
- Use `Pressable` for buttons. **Every tap target is at least 48 dp** (`minHeight: 48`, `minWidth: 48`, or `hitSlop`).
- Show customer photos with the core `Image` component. When there's no photo, show initials in a circle.
- `MoneyText` is the only place that formats money (`formatPeso(cents)` from `src/lib/money.ts` gives `₱1,250.00`). Dates display through `formatDate('2026-11-27')` from `src/lib/dates.ts`, which gives `Nov 27, 2026`.
- Colors, spacing and font sizes come from `src/lib/theme.ts`. Error red, the overdue tag and the primary button color are defined there once.

## Forms and validation
- Plain `useState` per field and a small `validate()` function that returns `{ fieldName: 'message' }`. No form library. It's easier to explain.
- `FormField` = label + `TextInput` + red error text under it. Saving is blocked while there are errors.
- Rules from the brief: required fields can't be empty; quantity and unit price must be > 0; a payment must be > 0 and ≤ the current balance; the promised date must be today or later; the username must be unique; the password needs at least 6 characters; confirm password must match.
- Money inputs: `keyboardType="decimal-pad"`. Turn the text into centavos with `parsePesoToCents()` in `src/lib/money.ts` and never do math in pesos with floats.
- Quantity: `keyboardType="number-pad"`. Password fields: `secureTextEntry`, `autoCapitalize="none"`.
- **Signature step:** the Save button stays disabled until the pad reports a signature. After saving, the entry is read-only: no edit or delete buttons on signed utang or payments.
- Dates: use the date picker available in Expo Go (`@react-native-community/datetimepicker`, installed with `npx expo install`). Store the result as `YYYY-MM-DD`.

## Responsive layout (required by the brief)
- Wrap every screen in `SafeAreaView` from `react-native-safe-area-context` (not the deprecated one from `react-native`).
- Flexbox and percentages only. **No fixed pixel widths** for containers.
- Lists use `FlatList`. Forms use `ScrollView` inside `KeyboardAvoidingView` (`behavior="height"` on Android, or the default `softwareKeyboardLayoutMode` resize). Check that the focused field and the Save button stay visible.
- `useWindowDimensions()`:
  - width ≥ 600 dp means the customer `FlatList` uses `numColumns={2}`. Change the `key` prop with the column count, because FlatList can't change `numColumns` on the fly.
  - The signature pad fills the available width, with a taller height in landscape (`width > height`).
- Text follows the system font size: never set `allowFontScaling={false}`. Let text wrap (`flexShrink: 1`) instead of fixing heights.
- **No horizontal scrolling** on any screen from 360 dp phones to tablets, in portrait and landscape.
- The Android back button must behave. If a form has unsaved input, ask before leaving. Use the API `expo-router` offers for this in the installed SDK. Since SDK 56, app code must not import from `@react-navigation/*` packages; always import navigation APIs from `expo-router`.

## Customers home
- Card: photo or initials, name, `MoneyText` balance, a red "Overdue" tag when overdue (the rule is in `CLAUDE.md`; the calculation comes from `src/db`).
- Search by name (a SQL `LIKE ?` with `%term%`) and sort by name / biggest balance / overdue first.
- A floating + button (48 dp minimum, bottom right, inside the safe area). `EmptyState` when there are no customers or no search results.
- Refresh the data when the screen gains focus (`useFocusEffect`), so balances update after a new utang or payment.

## Done checklist for each UI change
1. Works in Expo Go on an Android phone, in portrait and landscape.
2. Looks right at 360 dp wide and ≥ 600 dp wide, and at a large system font size.
3. Every button and input has an `accessibilityLabel`. Tap targets are ≥ 48 dp.
4. Errors show in red under the field and block saving.
5. Non-obvious logic has a short comment. `npx tsc --noEmit` passes.
6. Then stop at the end of the milestone so the student can test on their phone (see `CLAUDE.md`).
