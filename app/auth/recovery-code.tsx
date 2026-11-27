// Recovery code screen: shown right after Sign up and after resetting a
// forgotten password. The owner must confirm they wrote the code down
// before continuing; Continue then logs them in.

import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppButton from '@/components/AppButton';
import RecoveryCodeCard from '@/components/RecoveryCodeCard';
import Screen from '@/components/Screen';
import { useAuth } from '@/lib/AuthContext';
import { colors, fontSize, MIN_TAP_SIZE, radius, spacing } from '@/lib/theme';

export default function RecoveryCodeScreen() {
  const { pendingRecoveryCode, finishRecoveryCodeStep } = useAuth();
  const [wroteItDown, setWroteItDown] = useState(false);

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Recovery code' }} />
      {pendingRecoveryCode ? <RecoveryCodeCard code={pendingRecoveryCode} /> : null}

      {/* A simple checkbox: Continue stays off until it is ticked. */}
      <Pressable
        onPress={() => setWroteItDown((value) => !value)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: wroteItDown }}
        accessibilityLabel="I have written down my recovery code"
        style={styles.checkRow}
      >
        <View style={[styles.box, wroteItDown && styles.boxChecked]}>
          {wroteItDown ? <Text style={styles.tick}>✓</Text> : null}
        </View>
        <Text style={styles.checkLabel}>I have written down my recovery code</Text>
      </Pressable>

      <AppButton label="Continue" onPress={finishRecoveryCodeStep} disabled={!wroteItDown} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_SIZE,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  boxChecked: {
    backgroundColor: colors.primary,
  },
  tick: {
    color: colors.onPrimary,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  checkLabel: {
    flex: 1, // wraps instead of running off the screen with big fonts
    fontSize: fontSize.body,
    color: colors.text,
  },
});
