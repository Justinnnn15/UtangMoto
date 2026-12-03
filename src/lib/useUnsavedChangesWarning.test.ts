// Tests for useUnsavedChangesWarning. Run with: npm test
//
// The real "block leaving" logic lives inside expo-router and needs a phone,
// so these tests use a small stand-in that behaves the same way:
//   - while the block is on, a "go back" is stopped and the callback runs;
//   - repeat() switches the block off and then does the "go back";
//   - the function usePreventRemove returns switches the block off.
// The bug this guards against: tapping "Discard" sent "go back" again while
// the block was still on, so the warning came back forever.

import { Alert, type AlertButton } from 'react-native';

import { useUnsavedChangesWarning } from './useUnsavedChangesWarning';

// Shared state for the stand-in. (jest.mock may only use names that
// start with "mock".)
const mockNav = {
  blocked: false,
  left: false, // true once the screen has actually been left
  callback: null as null | ((event: { data: { action: object }; repeat: () => void }) => void),
  goBack(action: object = { type: 'GO_BACK' }) {
    if (mockNav.blocked && mockNav.callback) {
      mockNav.callback({
        data: { action },
        repeat: () => {
          mockNav.blocked = false;
          mockNav.goBack(action);
        },
      });
    } else {
      mockNav.left = true;
    }
  },
};

jest.mock('expo-router', () => ({
  usePreventRemove: (
    prevent: boolean,
    callback: (event: { data: { action: object }; repeat: () => void }) => void,
  ) => {
    mockNav.blocked = prevent;
    mockNav.callback = callback;
    return () => {
      mockNav.blocked = false;
    };
  },
  // Sending "go back" directly behaves like the real navigation: it is
  // blocked again while the block is on.
  useNavigation: () => ({ dispatch: (action: object) => mockNav.goBack(action) }),
}));

// Instead of a real pop-up, remember the buttons so a test can "tap" one.
let alertButtons: AlertButton[] = [];
let alertCount = 0;
beforeEach(() => {
  mockNav.blocked = false;
  mockNav.left = false;
  mockNav.callback = null;
  alertButtons = [];
  alertCount = 0;
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    alertCount += 1;
    alertButtons = buttons ?? [];
  });
});

function tap(label: string) {
  alertButtons.find((button) => button.text === label)?.onPress?.();
}

// The hook only calls usePreventRemove (replaced above), so it can be
// called like a normal function here.
test('Discard leaves the screen after ONE warning (no endless loop)', () => {
  useUnsavedChangesWarning(true);
  mockNav.goBack();
  expect(alertCount).toBe(1);
  expect(mockNav.left).toBe(false);

  tap('Discard');
  expect(mockNav.left).toBe(true);
  expect(alertCount).toBe(1); // the warning did not show again
});

test('Keep editing stays on the screen', () => {
  useUnsavedChangesWarning(true);
  mockNav.goBack();
  tap('Keep editing');
  expect(mockNav.left).toBe(false);
});

test('after saving, leaveWithoutWarning() lets the screen close with no warning', () => {
  const leaveWithoutWarning = useUnsavedChangesWarning(true);
  leaveWithoutWarning();
  mockNav.goBack();
  expect(mockNav.left).toBe(true);
  expect(alertCount).toBe(0);
});

test('an empty form leaves straight away', () => {
  useUnsavedChangesWarning(false);
  mockNav.goBack();
  expect(mockNav.left).toBe(true);
  expect(alertCount).toBe(0);
});

describe('recovery code screen: "You haven\'t saved your new code. Leave anyway?"', () => {
  // Same call as RecoveryCodeView makes.
  const { RECOVERY_LEAVE_WARNING: W } = jest.requireActual('./recoveryCodeText') as typeof import('./recoveryCodeText');
  const useRecoveryWarning = () => useUnsavedChangesWarning(true, W.title, W.message, W.buttons);

  test('back shows the warning with Stay / Leave anyway', () => {
    useRecoveryWarning();
    mockNav.goBack();
    expect(alertCount).toBe(1);
    expect(Alert.alert).toHaveBeenCalledWith(
      "You haven't saved your new code",
      expect.stringContaining('Leave anyway?'),
      expect.anything(),
    );
    expect(alertButtons.map((b) => b.text)).toEqual(['Stay', 'Leave anyway']);
  });

  test('Stay keeps the code on screen', () => {
    useRecoveryWarning();
    mockNav.goBack();
    tap('Stay');
    expect(mockNav.left).toBe(false);
  });

  test('Leave anyway leaves after one warning', () => {
    useRecoveryWarning();
    mockNav.goBack();
    tap('Leave anyway');
    expect(mockNav.left).toBe(true);
    expect(alertCount).toBe(1);
  });

  test('Continue (leaveWithoutWarning first) leaves with no warning', () => {
    const leaveWithoutWarning = useRecoveryWarning();
    leaveWithoutWarning();
    mockNav.goBack();
    expect(mockNav.left).toBe(true);
    expect(alertCount).toBe(0);
  });
});
