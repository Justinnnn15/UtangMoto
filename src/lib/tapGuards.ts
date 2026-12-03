// tapGuards.ts — stop a quick double tap from doing something twice.
//
// A button is only turned off ("disabled") after React draws the screen
// again. Two fast taps can both land before that, so without a guard a
// customer could be saved twice, or a screen opened twice.
// These two guards are plain functions (no React), so they are easy to test.

// 1. For buttons that OPEN a screen: after one tap, ignore more taps for a
//    short moment (long enough for the new screen to start opening).
//    `now` can be swapped in tests; on the phone it is the real clock.
export function createTapGuard(waitMs = 600, now: () => number = Date.now) {
  let lastTap = -Infinity;
  return function guard(action: () => void): void {
    const time = now();
    if (time - lastTap < waitMs) {
      return; // a second tap too soon: ignore it
    }
    lastTap = time;
    action();
  };
}

// 2. For SAVE actions that take time (database, files): while one save is
//    still running, more taps are ignored. When it finishes (or fails),
//    the next tap works again, e.g. to retry after an error.
export function createSingleFlight() {
  let running = false;
  return async function runOnce(task: () => Promise<void>): Promise<void> {
    if (running) {
      return; // already saving: ignore this tap
    }
    running = true;
    try {
      await task();
    } finally {
      running = false;
    }
  };
}
