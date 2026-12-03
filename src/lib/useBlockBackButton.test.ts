// Tests for useBlockBackButton. Run with: npm test
// useFocusEffect is replaced so the hook can run outside a screen: it runs
// the effect straight away ("screen comes into view") and keeps the cleanup
// ("screen is left").

import { BackHandler } from 'react-native';

import { useBlockBackButton } from './useBlockBackButton';

let mockCleanup: (() => void) | undefined;
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => (() => void) | undefined) => {
    mockCleanup = effect();
  },
}));
jest.mock('react', () => ({ ...jest.requireActual('react'), useCallback: (fn: unknown) => fn }));

test('the back button does nothing while the recovery code screen is shown', () => {
  let handler: ((...args: never[]) => boolean | null | undefined) | undefined;
  const remove = jest.fn();
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, h) => {
    handler = h as typeof handler;
    return { remove };
  });

  useBlockBackButton();
  expect(handler?.()).toBe(true); // true = "handled": the screen stays

  mockCleanup?.(); // Continue was pressed and the screen is left
  expect(remove).toHaveBeenCalled(); // the back button works again
});
