// Tests for the double-tap guards. Run with: npm test

import { createSingleFlight, createTapGuard } from './tapGuards';

describe('createTapGuard (buttons that open a screen)', () => {
  test('a quick second tap is ignored, a later tap works', () => {
    let clock = 1000;
    const guard = createTapGuard(600, () => clock);
    let opened = 0;

    guard(() => opened++);
    clock += 100; // double tap
    guard(() => opened++);
    expect(opened).toBe(1);

    clock += 600; // a real second tap, later
    guard(() => opened++);
    expect(opened).toBe(2);
  });
});

describe('createSingleFlight (save buttons)', () => {
  test('two taps while saving save only once', async () => {
    const runOnce = createSingleFlight();
    let saves = 0;
    let finish: () => void = () => {};
    const slowSave = () =>
      new Promise<void>((resolve) => {
        saves++;
        finish = resolve;
      });

    const first = runOnce(slowSave);
    const second = runOnce(slowSave); // the double tap
    finish();
    await Promise.all([first, second]);

    expect(saves).toBe(1);
  });

  test('after a failed save, the next tap can try again', async () => {
    const runOnce = createSingleFlight();
    let tries = 0;
    await expect(
      runOnce(async () => {
        tries++;
        throw new Error('disk full');
      }),
    ).rejects.toThrow('disk full');
    await runOnce(async () => {
      tries++;
    });
    expect(tries).toBe(2);
  });
});
