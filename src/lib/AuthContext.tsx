// AuthContext.tsx — keeps track of who is logged in, for the whole app.
//
// <AuthProvider> wraps every screen (see app/_layout.tsx). Any screen can
// call useAuth() to read the login state or to sign up, log in, log out,
// or reset a forgotten password with the recovery code.
// The root layout uses the state to decide which screens may open
// (rules in src/lib/authRoutes.ts).

import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import {
  getOwner,
  getOwnerByUsername,
  insertOwner,
  updatePassword,
  updateRecoveryCode,
} from '@/db/owner';
import {
  clearSession,
  createRecoveryCode,
  createSalt,
  hashPassword,
  hashRecoveryCode,
  passwordMatches,
  readSession,
  recoveryCodeMatches,
  saveSession,
} from './auth';
import { confirmWithPhoneLock, type PhoneLockResult } from './phoneLock';
import { readStartState } from './startState';

export type ResetResult = 'ok' | 'wrong-code' | 'no-code-set-up';

type AuthState = {
  loading: boolean; // true while the saved session is being checked at start-up
  ownerExists: boolean; // false only before the very first sign-up
  ownerId: number | null; // the logged-in owner, or null when logged out
  // A brand-new recovery code the owner must see and write down. While it
  // is set, only the recovery code screen can open.
  pendingRecoveryCode: string | null;
  signUp: (input: { storeName: string; username: string; password: string }) => Promise<void>;
  // The owner pressed Continue on the recovery code screen: log them in.
  finishRecoveryCodeStep: () => Promise<void>;
  logIn: (username: string, password: string) => Promise<boolean>;
  logOut: () => Promise<void>;
  // Re-checks the logged-in owner's password before a risky action
  // (deleting a customer, adding a correction, restoring a backup).
  verifyPassword: (password: string) => Promise<boolean>;
  // Settings → Change password. Returns false if the current password is wrong.
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  // Log in → Forgot password: sets a new password if the recovery code is
  // right, then makes a new recovery code (the used one stops working).
  resetPasswordWithCode: (recoveryCode: string, newPassword: string) => Promise<ResetResult>;
  // Log in → Forgot password → Use phone lock: the phone's own lock
  // (fingerprint / PIN) must be unlocked first. Then the same as above.
  resetPasswordWithPhoneLock: (newPassword: string) => Promise<PhoneLockResult>;
  // Settings → Recovery code: returns the new code, or null if the
  // current password is wrong.
  makeNewRecoveryCode: (currentPassword: string) => Promise<string | null>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [loading, setLoading] = useState(true);
  const [ownerExists, setOwnerExists] = useState(false);
  const [ownerId, setOwnerId] = useState<number | null>(null);
  const [pendingRecoveryCode, setPendingRecoveryCode] = useState<string | null>(null);
  // Who to log in once the recovery code has been seen.
  const [pendingOwnerId, setPendingOwnerId] = useState<number | null>(null);

  // At start-up: is there an owner account, and is a login saved?
  // readStartState never throws (see startState.ts), so the loading
  // spinner always ends, even if the phone's storage fails.
  useEffect(() => {
    readStartState({
      getOwnerId: async () => (await getOwner(db))?.id ?? null,
      readSession,
      clearSession,
    }).then((start) => {
      setOwnerExists(start.ownerExists);
      setOwnerId(start.ownerId);
      setLoading(false);
    });
  }, [db]);

  // Makes a new recovery code for an owner and saves only its hash.
  // Returns the code itself, to show the owner once.
  async function saveNewRecoveryCode(id: number): Promise<string> {
    const code = createRecoveryCode();
    const salt = createSalt();
    await updateRecoveryCode(db, id, await hashRecoveryCode(code, salt), salt);
    return code;
  }

  // Creates the owner account. The owner is logged in only after they have
  // seen their recovery code (see finishRecoveryCodeStep).
  // Throws an Error with a message (e.g. 'That username is already taken.').
  async function signUp(input: { storeName: string; username: string; password: string }) {
    const salt = createSalt();
    const recoveryCode = createRecoveryCode();
    const recoverySalt = createSalt();
    const newId = await insertOwner(db, {
      storeName: input.storeName,
      username: input.username,
      passwordHash: await hashPassword(input.password, salt),
      salt,
      recoveryCodeHash: await hashRecoveryCode(recoveryCode, recoverySalt),
      recoverySalt,
    });
    setOwnerExists(true); // from now on, Sign up is gone for good
    setPendingOwnerId(newId);
    setPendingRecoveryCode(recoveryCode);
  }

  async function finishRecoveryCodeStep() {
    if (pendingOwnerId !== null) {
      await saveSession(pendingOwnerId);
      setOwnerId(pendingOwnerId);
    }
    setPendingOwnerId(null);
    setPendingRecoveryCode(null);
  }

  // Returns false for a wrong username OR a wrong password. The screen shows
  // one message for both, so nobody can find out which usernames exist.
  async function logIn(username: string, password: string): Promise<boolean> {
    const owner = await getOwnerByUsername(db, username);
    if (owner === null || !(await passwordMatches(password, owner))) {
      return false;
    }
    await saveSession(owner.id);
    setOwnerId(owner.id);
    return true;
  }

  async function logOut() {
    await clearSession();
    setOwnerId(null);
    // Read the database again (a restore may have just replaced the owner).
    // An account still exists, so the app goes to Log in, never Sign up.
    setOwnerExists((await getOwner(db)) !== null);
  }

  async function verifyPassword(password: string): Promise<boolean> {
    const owner = await getOwner(db);
    if (owner === null || owner.id !== ownerId) {
      return false;
    }
    return passwordMatches(password, owner);
  }

  async function changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    if (ownerId === null || !(await verifyPassword(currentPassword))) {
      return false;
    }
    // A brand-new salt every time the password changes.
    const salt = createSalt();
    await updatePassword(db, ownerId, await hashPassword(newPassword, salt), salt);
    return true;
  }

  async function resetPasswordWithCode(recoveryCode: string, newPassword: string): Promise<ResetResult> {
    const owner = await getOwner(db);
    if (owner === null || !owner.recovery_code_hash) {
      return 'no-code-set-up';
    }
    if (!(await recoveryCodeMatches(recoveryCode, owner))) {
      return 'wrong-code';
    }
    await setNewPasswordAndCode(owner.id, newPassword);
    return 'ok';
  }

  async function resetPasswordWithPhoneLock(newPassword: string): Promise<PhoneLockResult> {
    const owner = await getOwner(db);
    if (owner === null) {
      return 'cancelled';
    }
    // The password only changes if the phone says its lock was unlocked.
    const lock = await confirmWithPhoneLock();
    if (lock !== 'ok') {
      return lock;
    }
    await setNewPasswordAndCode(owner.id, newPassword);
    return 'ok';
  }

  // Both ways of resetting end the same: the new password is saved, and a
  // NEW recovery code replaces the old one (it may have been lost or used)
  // and is shown next.
  async function setNewPasswordAndCode(id: number, newPassword: string) {
    const salt = createSalt();
    await updatePassword(db, id, await hashPassword(newPassword, salt), salt);
    const newCode = await saveNewRecoveryCode(id);
    setPendingOwnerId(id);
    setPendingRecoveryCode(newCode);
  }

  async function makeNewRecoveryCode(currentPassword: string): Promise<string | null> {
    if (ownerId === null || !(await verifyPassword(currentPassword))) {
      return null;
    }
    return saveNewRecoveryCode(ownerId);
  }

  return (
    <AuthContext.Provider
      value={{
        loading,
        ownerExists,
        ownerId,
        pendingRecoveryCode,
        signUp,
        finishRecoveryCodeStep,
        logIn,
        logOut,
        verifyPassword,
        changePassword,
        resetPasswordWithCode,
        resetPasswordWithPhoneLock,
        makeNewRecoveryCode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Use inside any screen: const { ownerId, logOut } = useAuth();
export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error('useAuth() must be used inside <AuthProvider>.');
  }
  return value;
}
