// Tests for which screens may open. Run with: npm test

import { screenAccess, startScreen, type AuthStatus } from './authRoutes';

const status = (overrides: Partial<AuthStatus>): AuthStatus => ({
  loading: false,
  ownerExists: true,
  loggedIn: false,
  showingRecoveryCode: false,
  ...overrides,
});

test('very first launch (no account): only Sign up', () => {
  const s = status({ ownerExists: false });
  expect(screenAccess(s)).toEqual({ signUp: true, logIn: false, recoveryCode: false, app: false });
  expect(startScreen(s)).toBe('/auth/sign-up');
});

test('after sign-up the recovery code comes first, and nothing else opens', () => {
  const s = status({ showingRecoveryCode: true });
  expect(screenAccess(s)).toEqual({ signUp: false, logIn: false, recoveryCode: true, app: false });
  expect(startScreen(s)).toBe('/auth/recovery-code');
});

test('logged out (also after a restore): only Log in, never Sign up', () => {
  const s = status({ loggedIn: false });
  expect(screenAccess(s)).toEqual({ signUp: false, logIn: true, recoveryCode: false, app: false });
  expect(startScreen(s)).toBe('/auth/login');
});

test('logged in: customers and settings, no auth screens', () => {
  const s = status({ loggedIn: true });
  expect(screenAccess(s)).toEqual({ signUp: false, logIn: false, recoveryCode: false, app: true });
  expect(startScreen(s)).toBe('/customers');
});

test('while loading, nothing opens yet', () => {
  expect(screenAccess(status({ loading: true }))).toEqual({
    signUp: false,
    logIn: false,
    recoveryCode: false,
    app: false,
  });
  expect(startScreen(status({ loading: true }))).toBeNull();
});

test('once an account exists, Sign up is never allowed in any state', () => {
  for (const loggedIn of [false, true]) {
    for (const showingRecoveryCode of [false, true]) {
      expect(screenAccess(status({ loggedIn, showingRecoveryCode })).signUp).toBe(false);
    }
  }
});
