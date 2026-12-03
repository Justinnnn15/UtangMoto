// theme.ts — the app's colors, spacing and text sizes in one place.
// Screens and components import these values instead of typing colors
// or numbers directly, so the look stays consistent and is easy to change.

export const colors = {
  primary: '#1B6B4F', // deep green: buttons, header
  onPrimary: '#FFFFFF', // text on top of primary
  danger: '#C62828', // error messages and the "Overdue" tag
  onDanger: '#FFFFFF',
  background: '#F6F7F5', // screen background
  surface: '#FFFFFF', // cards and inputs
  text: '#1A1A1A', // main text
  textMuted: '#5F6368', // secondary text (still readable: about 6:1 on white)
  border: '#D9DCD6',
  highlight: '#E3F2EA', // light green behind a card that was just added
};

// Spacing steps. Use these for margin, padding and gap.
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
};

// The brief requires every button or tappable thing to be at least 48 dp.
export const MIN_TAP_SIZE = 48;

export const radius = {
  sm: 6,
  md: 10,
  round: 999, // fully round, e.g. the floating + button
};

// Header look shared by every Stack navigator (app/_layout.tsx and
// app/customers/_layout.tsx), so all screens look the same.
export const headerOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onPrimary,
  contentStyle: { backgroundColor: colors.background },
};
