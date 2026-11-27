// authRoutes.ts — decides which screens may open, from the login state.
// Kept as plain functions (no React) so the rules can be unit-tested.
//
// The rules:
//   - Sign up only exists on the very first launch, before any owner
//     account exists. Once an account exists, the app never shows Sign up
//     again (not after logging out, not after a restore).
//   - Right after sign-up or a password reset, the new recovery code must be
//     seen first; nothing else opens until the owner presses Continue.
//   - With an account but nobody logged in: only Log in and Forgot password.
//   - Logged in: the customer screens and Settings.

export type AuthStatus = {
  loading: boolean; // still reading the saved login at start-up
  ownerExists: boolean;
  loggedIn: boolean;
  showingRecoveryCode: boolean; // a new recovery code is waiting to be seen
};

export type ScreenAccess = {
  signUp: boolean;
  logIn: boolean; // Log in and Forgot password
  recoveryCode: boolean;
  app: boolean; // customers and settings
};

export function screenAccess(status: AuthStatus): ScreenAccess {
  if (status.loading) {
    return { signUp: false, logIn: false, recoveryCode: false, app: false };
  }
  if (status.showingRecoveryCode) {
    return { signUp: false, logIn: false, recoveryCode: true, app: false };
  }
  return {
    signUp: !status.ownerExists,
    logIn: status.ownerExists && !status.loggedIn,
    recoveryCode: false,
    app: status.ownerExists && status.loggedIn,
  };
}

// Where the start screen (app/index.tsx) sends the owner, or null while loading.
export function startScreen(
  status: AuthStatus,
): '/auth/sign-up' | '/auth/login' | '/auth/recovery-code' | '/customers' | null {
  const access = screenAccess(status);
  if (access.recoveryCode) return '/auth/recovery-code';
  if (access.signUp) return '/auth/sign-up';
  if (access.logIn) return '/auth/login';
  if (access.app) return '/customers';
  return null;
}
