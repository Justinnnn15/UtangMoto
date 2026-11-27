// auth.ts — password hashing and the saved login session.
//
// We never store the password itself. At sign-up we make a random "salt",
// join it to the password, and store only the SHA-256 hash of the result.
// At log-in we hash what the owner typed with the same salt and compare.
// Because every account gets its own random salt, two owners with the same
// password would still get different hashes.

import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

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
