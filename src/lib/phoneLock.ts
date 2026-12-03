// phoneLock.ts — "Forgot password? Use phone lock": the owner proves it's
// them with the phone's own screen lock (fingerprint, face, PIN, pattern
// or password), then sets a new password. All offline; the phone checks
// the lock itself and only tells the app "yes" or "no".

import * as LocalAuthentication from 'expo-local-authentication';

export type PhoneLockResult =
  | 'ok' // the owner unlocked
  | 'no-lock' // this phone has no screen lock the app can use
  | 'cancelled'; // the owner closed the prompt, or it failed

// Does this phone have any screen lock set up?
export async function phoneHasLock(): Promise<boolean> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

// Shows the phone's own unlock prompt.
export async function confirmWithPhoneLock(): Promise<PhoneLockResult> {
  if (!(await phoneHasLock())) {
    return 'no-lock';
  }
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock to reset your UtangMoto password',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false, // PIN / pattern / password also allowed
    });
    if (result.success) {
      return 'ok';
    }
    // The phone says no usable lock is set up after all.
    if (result.error === 'not_enrolled' || result.error === 'passcode_not_set') {
      return 'no-lock';
    }
    return 'cancelled';
  } catch {
    return 'cancelled';
  }
}
