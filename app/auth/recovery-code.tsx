// Recovery code screen: shown right after Sign up and after resetting a
// forgotten password. The owner must confirm they wrote the code down (or
// saved it) before continuing; Continue then logs them in.
// The same RecoveryCodeView is used in Settings → Recovery code.

import { Stack } from 'expo-router';

import RecoveryCodeView from '@/components/RecoveryCodeView';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';

export default function RecoveryCodeScreen() {
  const { pendingRecoveryCode, finishRecoveryCodeStep } = useAuth();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Recovery code' }} />
      {pendingRecoveryCode ? (
        <RecoveryCodeView code={pendingRecoveryCode} onContinue={finishRecoveryCodeStep} />
      ) : null}
    </Screen>
  );
}
