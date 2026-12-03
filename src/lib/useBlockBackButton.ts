// useBlockBackButton.ts — turns off Android's back button (and back
// gesture) while a screen is in view. Used on the recovery code screen
// after Sign up, so the owner can only leave by ticking the checkbox and
// pressing Continue.

import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';

export function useBlockBackButton(): void {
  useFocusEffect(
    useCallback(() => {
      // Returning true tells Android "handled", so nothing happens.
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
      // When the screen is left (via Continue), the back button works again.
      return () => subscription.remove();
    }, []),
  );
}
