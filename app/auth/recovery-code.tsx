// Recovery code screen: shown right after Sign up and after resetting a
// forgotten password. The owner must confirm they wrote the code down (or
// saved it) before continuing; Continue then logs them in.
// The same RecoveryCodeView is used in Settings → Recovery code.
//
// Android's back button is turned off here, so the only way out is the
// checkbox + Continue (the code can never be shown again).

import { Stack } from 'expo-router';

import RecoveryCodeView from '@/components/RecoveryCodeView';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { useBlockBackButton } from '@/lib/useBlockBackButton';

export default function RecoveryCodeScreen() {
  const { pendingRecoveryCode, finishRecoveryCodeStep } = useAuth();
  useBlockBackButton();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Recovery code' }} />
      {pendingRecoveryCode ? (
        <RecoveryCodeView code={pendingRecoveryCode} onContinue={finishRecoveryCodeStep} />
      ) : null}
    </Screen>
  );
}
