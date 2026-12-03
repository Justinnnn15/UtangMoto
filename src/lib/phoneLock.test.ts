// Tests for "Use phone lock" on Forgot password. Run with: npm test
// The real phone prompt is replaced by a stand-in we control.

import { confirmWithPhoneLock, phoneHasLock } from './phoneLock';

const mockLock = {
  level: 2, // 0 = no lock, higher = PIN or fingerprint
  result: { success: true } as { success: boolean; error?: string },
  throws: false,
};
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0 },
  getEnrolledLevelAsync: async () => {
    if (mockLock.throws) throw new Error('broken');
    return mockLock.level;
  },
  authenticateAsync: async () => mockLock.result,
}));

beforeEach(() => {
  mockLock.level = 2;
  mockLock.result = { success: true };
  mockLock.throws = false;
});

test('unlocking the phone allows the reset', async () => {
  expect(await confirmWithPhoneLock()).toBe('ok');
});

test('a phone with no screen lock says so (use the recovery code instead)', async () => {
  mockLock.level = 0;
  expect(await phoneHasLock()).toBe(false);
  expect(await confirmWithPhoneLock()).toBe('no-lock');
});

test('closing the prompt or a wrong finger does NOT allow the reset', async () => {
  mockLock.result = { success: false, error: 'user_cancel' };
  expect(await confirmWithPhoneLock()).toBe('cancelled');
  mockLock.result = { success: false, error: 'authentication_failed' };
  expect(await confirmWithPhoneLock()).toBe('cancelled');
});

test('the phone reporting no usable lock counts as no lock', async () => {
  mockLock.result = { success: false, error: 'not_enrolled' };
  expect(await confirmWithPhoneLock()).toBe('no-lock');
});

test('an error while checking never allows the reset', async () => {
  mockLock.throws = true;
  expect(await confirmWithPhoneLock()).toBe('no-lock');
});
