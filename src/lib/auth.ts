// auth.ts — password hashing and the saved login session.
//
// We never store the password itself. At sign-up we make a random "salt",
// join it to the password, and store only the SHA-256 hash of the result.
// At log-in we hash what the owner typed with the same salt and compare.
// Because every account gets its own random salt, two owners with the same
// password would still get different hashes.

import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { normalizeRecoveryCode } from './recoveryCodeText';

// Name under which the logged-in owner's id is saved on the phone.
const SESSION_KEY = 'utangmoto.session';

// 16 random bytes written as 32 hex characters, e.g. '9f3a…'.
export function createSalt(): string {
  const bytes = Crypto.getRandomBytes(16);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// SHA-256 of salt + password, as hex text.
export async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + password);
}

// True if the typed password matches the stored hash.
export async function passwordMatches(
  password: string,
  stored: { password_hash: string; salt: string },
): Promise<boolean> {
  const hash = await hashPassword(password, stored.salt);
  return hash === stored.password_hash;
}

// --- Recovery code: resets a forgotten password, with no internet. ---
// At sign-up the owner gets a random 8-character code to write on paper.
// Like the password, only its salted hash is stored. Each code works once:
// using it (or making a new one in Settings) replaces it with a new code.

// Letters and digits that are hard to mix up when written by hand
// (no 0/O, 1/I/L). 31 characters.
const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const RECOVERY_LENGTH = 8;

// A new random code, e.g. 'K7QM-3RXP' (the dash is only for reading).
export function createRecoveryCode(): string {
  let code = '';
  while (code.length < RECOVERY_LENGTH) {
    for (const byte of Crypto.getRandomBytes(RECOVERY_LENGTH)) {
      // A byte is 0–255. Using only bytes below 248 (= 31 × 8) makes every
      // character equally likely; the others are thrown away.
      if (byte < 248 && code.length < RECOVERY_LENGTH) {
        code += RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length];
      }
    }
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// normalizeRecoveryCode (capitals, no spaces or dashes) lives in
// recoveryCodeText.ts with the other code-display helpers; it is
// re-exported here so existing imports keep working.
export { normalizeRecoveryCode };

export async function hashRecoveryCode(code: string, salt: string): Promise<string> {
  return hashPassword(normalizeRecoveryCode(code), salt);
}

// True if the typed code matches the stored hash.
export async function recoveryCodeMatches(
  typed: string,
  stored: { recovery_code_hash: string | null; recovery_salt: string | null },
): Promise<boolean> {
  if (!stored.recovery_code_hash || !stored.recovery_salt) {
    return false;
  }
  return (await hashRecoveryCode(typed, stored.recovery_salt)) === stored.recovery_code_hash;
}

// --- Session: remembers who is logged in, even after the app closes. ---
// SecureStore keeps the value in Android's encrypted storage.

export async function saveSession(ownerId: number): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, String(ownerId));
}

// The saved owner id, or null if nobody is logged in.
export async function readSession(): Promise<number | null> {
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  const id = Number(value);
  return value !== null && Number.isInteger(id) ? id : null;
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
