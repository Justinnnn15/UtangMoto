// Tests for password hashing and the saved session. Run with: npm test
//
// expo-crypto and expo-secure-store only work on a phone, so for these
// tests we swap them for stand-ins: Node's own crypto for hashing, and a
// simple in-memory list for SecureStore.

import {
  clearSession,
  createRecoveryCode,
  createSalt,
  hashPassword,
  hashRecoveryCode,
  normalizeRecoveryCode,
  passwordMatches,
  readSession,
  recoveryCodeMatches,
  saveSession,
} from './auth';

// jest.mock runs before the imports above, so the stand-in loads Node's
// crypto module itself with require().
jest.mock('expo-crypto', () => {
  const nodeCrypto = require('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomBytes: (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
    digestStringAsync: async (_algorithm: string, data: string) =>
      nodeCrypto.createHash('sha256').update(data).digest('hex'),
  };
});

jest.mock('expo-secure-store', () => {
  const saved = new Map<string, string>();
  return {
    setItemAsync: async (key: string, value: string) => void saved.set(key, value),
    getItemAsync: async (key: string) => saved.get(key) ?? null,
    deleteItemAsync: async (key: string) => void saved.delete(key),
  };
});

describe('password hashing', () => {
  test('a salt is 32 hex characters and different every time', () => {
    const a = createSalt();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(createSalt()).not.toBe(a);
  });

  test('the hash never contains the plain password', async () => {
    const hash = await hashPassword('secret1', createSalt());
    expect(hash).toMatch(/^[0-9a-f]{64}$/); // SHA-256 = 64 hex characters
    expect(hash).not.toContain('secret1');
  });

  test('same password with different salts gives different hashes', async () => {
    expect(await hashPassword('secret1', 'aaaa')).not.toBe(await hashPassword('secret1', 'bbbb'));
  });

  test('passwordMatches accepts the right password and rejects others', async () => {
    const salt = createSalt();
    const stored = { salt, password_hash: await hashPassword('secret1', salt) };
    expect(await passwordMatches('secret1', stored)).toBe(true);
    expect(await passwordMatches('secret2', stored)).toBe(false);
    expect(await passwordMatches('Secret1', stored)).toBe(false); // case matters
  });
});

describe('session', () => {
  test('save, read back, then clear', async () => {
    expect(await readSession()).toBeNull();
    await saveSession(1);
    expect(await readSession()).toBe(1);
    await clearSession();
    expect(await readSession()).toBeNull();
  });
});

describe('recovery code', () => {
  test('looks like XXXX-XXXX using only easy-to-read characters', () => {
    for (let i = 0; i < 50; i++) {
      const code = createRecoveryCode();
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
      expect(code).not.toMatch(/[01ILO]/); // no look-alike characters
    }
  });

  test('is different every time', () => {
    const codes = new Set(Array.from({ length: 20 }, () => createRecoveryCode()));
    expect(codes.size).toBe(20);
  });

  test('typing it in lower case, with spaces or without the dash still works', async () => {
    expect(normalizeRecoveryCode(' k7qm 3rxp ')).toBe('K7QM3RXP');
    const salt = createSalt();
    const stored = { recovery_salt: salt, recovery_code_hash: await hashRecoveryCode('K7QM-3RXP', salt) };
    expect(await recoveryCodeMatches('k7qm3rxp', stored)).toBe(true);
    expect(await recoveryCodeMatches('K7QM 3RXP', stored)).toBe(true);
    expect(await recoveryCodeMatches('K7QM-3RXQ', stored)).toBe(false);
  });

  test('only the hash is stored: it does not contain the code', async () => {
    const hash = await hashRecoveryCode('K7QM-3RXP', createSalt());
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('K7QM');
  });

  test('an account with no recovery code set up never matches', async () => {
    expect(await recoveryCodeMatches('K7QM-3RXP', { recovery_salt: null, recovery_code_hash: null })).toBe(false);
  });
});
