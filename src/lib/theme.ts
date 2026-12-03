// theme.ts — the app's colors, spacing, corner radius and text sizes in
// one place. Screens and components import these values instead of typing
// colors or numbers directly, so the look stays consistent.
//
// The look: a store owner's utang notebook, made digital. Warm paper,
// dark ink, thin ruled lines, and ONE accent color (green). Red is used
// only for "Overdue" and error messages.

export const colors = {
  primary: '#1B6B4F', // the only accent: main buttons, links, payments (6.0:1 on paper)
  onPrimary: '#FFFFFF', // text on top of primary
  danger: '#B3261E', // ONLY for Overdue and errors (6.0:1 on paper)
  onDanger: '#FFFFFF',
  background: '#FAF6EE', // warm off-white "paper"
  surface: '#FFFDF8', // slightly lighter paper: inputs, receipts
  text: '#1F1B16', // dark "ink"
  textMuted: '#5C554B', // secondary text, 6.8:1 on paper (needs 4.5:1)
  border: '#D8CEBC', // input boxes
  rule: '#E6DDCC', // thin notebook lines between rows
  highlight: '#E4EFE7', // light green behind a row that was just added
  tagBackground: '#EFE7D8', // initials circles: quiet, not another color
};

// The ONE spacing scale. Use these for margin, padding and gap.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// Font sizes. They are a starting size only: Android still scales text
// up when the owner picks a bigger font in phone settings.
export const fontSize = {
  small: 14,
  body: 16,
  title: 20,
  heading: 24,
  balance: 32, // the big balance on the customer profile
};

// The ONE corner radius, used by every box, button and input.
// (round is only for true circles: photos and the + button.)
export const radius = {
  box: 6,
  round: 999,
};

// The brief requires every button or tappable thing to be at least 48 dp.
export const MIN_TAP_SIZE = 48;

// Thin ruled line, like the lines in a notebook.
export const RULE_WIDTH = 1;

// Money: every digit the same width, so amounts line up in a column.
export const moneyText = {
  fontVariant: ['tabular-nums' as const],
};

// Header look shared by every Stack navigator (app/_layout.tsx,
// customers/_layout.tsx and settings/_layout.tsx): plain paper with dark
// text and no shadow, so the screen reads like one page.
export const headerOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.background },
};
