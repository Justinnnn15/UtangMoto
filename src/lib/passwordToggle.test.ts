// Tests for the eye button in password fields. Run with: npm test

import { passwordToggle } from './passwordToggle';

test('a hidden password offers "Show password" with an open eye', () => {
  expect(passwordToggle(true)).toEqual({ icon: 'eye-outline', label: 'Show password' });
});

test('a visible password offers "Hide password" with a crossed-out eye', () => {
  expect(passwordToggle(false)).toEqual({ icon: 'eye-off-outline', label: 'Hide password' });
});
