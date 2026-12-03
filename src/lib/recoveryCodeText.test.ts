// Tests for how the recovery code is shown, copied and shared.
// Run with: npm test

import {
  normalizeRecoveryCode,
  recoveryCodeForCopy,
  recoveryCodeShareMessage,
  recoveryCodeSpoken,
  splitRecoveryCode,
} from './recoveryCodeText';

test('normalizeRecoveryCode ignores case, spaces and the dash', () => {
  expect(normalizeRecoveryCode(' k7qm 3rxp ')).toBe('K7QM3RXP');
  expect(normalizeRecoveryCode('K7QM-3RXP')).toBe('K7QM3RXP');
});

test('the code is split into two groups of four for the screen', () => {
  expect(splitRecoveryCode('K7QM-3RXP')).toEqual(['K7QM', '3RXP']);
  expect(splitRecoveryCode('k7qm3rxp')).toEqual(['K7QM', '3RXP']);
});

test('Copy puts the code with its dash on the clipboard', () => {
  expect(recoveryCodeForCopy('K7QM-3RXP')).toBe('K7QM-3RXP');
  expect(recoveryCodeForCopy('k7qm 3rxp')).toBe('K7QM-3RXP');
});

test('the shared message has the code and says what it is for', () => {
  const message = recoveryCodeShareMessage('K7QM-3RXP');
  expect(message).toContain('K7QM-3RXP');
  expect(message).toContain('UtangMoto');
  expect(message).toContain('Forgot password?');
});

test('TalkBack reads the code one character at a time', () => {
  expect(recoveryCodeSpoken('K7QM-3RXP')).toBe('K 7 Q M, 3 R X P');
});
