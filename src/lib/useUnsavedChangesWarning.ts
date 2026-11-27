// useUnsavedChangesWarning.ts — asks "Discard this utang?" when the owner
// tries to leave a half-filled form with the back button (the phone's
// button, a back swipe, or the arrow in the header).
//
// Usage in a screen:
//   const leaveWithoutWarning = useUnsavedChangesWarning(formHasText);
//   ...after saving: leaveWithoutWarning(); router.back();

import { useNavigation, usePreventRemove } from 'expo-router';
import { useRef } from 'react';
import { Alert } from 'react-native';

export function useUnsavedChangesWarning(
  hasUnsavedChanges: boolean,
  title = 'Discard changes?',
  message = 'What you typed has not been saved. If you leave now, it will be lost.',
): () => void {
  const navigation = useNavigation();
  // Set to true right before leaving on purpose (after a successful save),
  // so the warning doesn't pop up then.
  const allowLeaving = useRef(false);

  // While hasUnsavedChanges is true, leaving the screen is paused and this
  // callback runs instead. data.action is the "go back" that was stopped.
  usePreventRemove(hasUnsavedChanges, ({ data }) => {
    if (allowLeaving.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert(title, message, [
      { text: 'Keep editing', style: 'cancel' },
      // Doing the stopped action now actually leaves the screen.
      { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  return () => {
    allowLeaving.current = true;
  };
}
