// startState.ts — what the app knows when it starts: is there an owner
// account, and is a login saved? Used by AuthContext at start-up.
//
// It never throws. If the phone's secure storage or the database fails,
// the app still leaves the loading spinner (it used to spin forever):
//   - the saved login can't be read  -> logged out (go to Log in)
//   - the owner can't be read        -> treat as "account exists", so the
//     app shows Log in and NEVER offers Sign up for a second account.

export type StartState = { ownerExists: boolean; ownerId: number | null };

type Deps = {
  getOwnerId: () => Promise<number | null>; // the owner's id, or null if none
  readSession: () => Promise<number | null>; // the saved logged-in id
  clearSession: () => Promise<void>;
};

export async function readStartState(deps: Deps): Promise<StartState> {
  let ownerId: number | null;
  try {
    ownerId = await deps.getOwnerId();
  } catch {
    return { ownerExists: true, ownerId: null };
  }

  let savedId: number | null = null;
  try {
    savedId = await deps.readSession();
  } catch {
    savedId = null;
  }

  if (ownerId !== null && savedId === ownerId) {
    return { ownerExists: true, ownerId };
  }
  if (savedId !== null) {
    // A saved id that doesn't match the owner is useless; forget it.
    await deps.clearSession().catch(() => {});
  }
  return { ownerExists: ownerId !== null, ownerId: null };
}
