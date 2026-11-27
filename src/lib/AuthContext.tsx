// AuthContext.tsx — keeps track of who is logged in, for the whole app.
//
// <AuthProvider> wraps every screen (see app/_layout.tsx). Any screen can
// call useAuth() to read the login state or to sign up, log in or log out.
// The root layout uses the state to decide which screens may open.

import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { getOwner, getOwnerByUsername, insertOwner, updatePassword } from '@/db/owner';
import {
  clearSession,
  createSalt,
  hashPassword,
  passwordMatches,
  readSession,
  saveSession,
} from './auth';

type AuthState = {
  loading: boolean; // true while the saved session is being checked at start-up
  ownerExists: boolean; // false until someone signs up (then Sign up is hidden)
  ownerId: number | null; // the logged-in owner, or null when logged out
  signUp: (input: { storeName: string; username: string; password: string }) => Promise<void>;
  logIn: (username: string, password: string) => Promise<boolean>;
  logOut: () => Promise<void>;
  // Re-checks the logged-in owner's password before a risky action
  // (deleting a customer, adding a correction).
  verifyPassword: (password: string) => Promise<boolean>;
  // Settings → Change password. Returns false if the current password is wrong.
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [loading, setLoading] = useState(true);
  const [ownerExists, setOwnerExists] = useState(false);
  const [ownerId, setOwnerId] = useState<number | null>(null);

  // At start-up: is there an owner account, and is a login saved?
  useEffect(() => {
    async function loadSession() {
      const owner = await getOwner(db);
      const savedId = await readSession();
      setOwnerExists(owner !== null);

      if (owner !== null && savedId === owner.id) {
        setOwnerId(owner.id);
      } else if (savedId !== null) {
        // A saved id that doesn't match the owner is useless; forget it.
        await clearSession();
      }
      setLoading(false);
    }
    loadSession();
  }, [db]);

  // Creates the owner account and logs them in straight away.
  // Throws an Error with a message (e.g. 'That username is already taken.').
  async function signUp(input: { storeName: string; username: string; password: string }) {
    const salt = createSalt();
    const passwordHash = await hashPassword(input.password, salt);
    const newId = await insertOwner(db, {
      storeName: input.storeName,
      username: input.username,
      passwordHash,
      salt,
    });
    await saveSession(newId);
    setOwnerExists(true);
    setOwnerId(newId);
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

  return (
    <AuthContext.Provider
      value={{ loading, ownerExists, ownerId, signUp, logIn, logOut, verifyPassword, changePassword }}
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
