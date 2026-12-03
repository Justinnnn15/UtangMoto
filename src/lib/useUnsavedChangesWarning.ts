// useUnsavedChangesWarning.ts — asks "Discard this ...?" when the owner
// tries to leave a half-filled form with the back button (the phone's
// button, a back swipe, or the arrow in the header).
//
// Usage in a screen:
//   const leaveWithoutWarning = useUnsavedChangesWarning(formHasText);
//   ...after saving: leaveWithoutWarning(); router.back();

import { usePreventRemove } from 'expo-router';
import { Alert } from 'react-native';

// The two buttons in the warning. Forms use the defaults; the recovery
// code screen uses "Stay" / "Leave anyway".
export type WarningButtons = { stay: string; leave: string };
const FORM_BUTTONS: WarningButtons = { stay: 'Keep editing', leave: 'Discard' };

export function useUnsavedChangesWarning(
  hasUnsavedChanges: boolean,
  title = 'Discard changes?',
  message = 'What you typed has not been saved. If you leave now, it will be lost.',
  buttons: WarningButtons = FORM_BUTTONS,
): () => void {
  // While hasUnsavedChanges is true, leaving the screen is blocked and the
  // callback below runs instead.
  //
  // IMPORTANT: to really leave, the block must be switched off FIRST.
  // Sending the same "go back" again while the block is still on just gets
  // blocked again, and the warning would pop up over and over (bug fixed
  // after milestone 8). expo-router gives us two safe ways:
  //   repeat()            -> switch the block off, then do the stopped "go back"
  //   disablePrevention() -> switch the block off (returned by usePreventRemove)
  const disablePrevention = usePreventRemove(hasUnsavedChanges, ({ repeat }) => {
    Alert.alert(title, message, [
      { text: buttons.stay, style: 'cancel' },
      { text: buttons.leave, style: 'destructive', onPress: repeat },
    ]);
  });

  // The screen calls this right before leaving on purpose (after saving),
  // so leaving isn't blocked and no warning shows.
  return disablePrevention;
}
