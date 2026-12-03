// ChangePasswordSettings.tsx — Settings → Change password. The current
// password must be right; the new one follows the same rules as sign-up.

import { useRef, useState } from 'react';

import { useAuth } from '@/lib/AuthContext';
import {
  hasNoErrors,
  validateChangePassword,
  type ChangePasswordInput,
  type FormErrors,
} from '@/lib/validation';
import { createSingleFlight } from '@/lib/tapGuards';
import AppButton from './AppButton';
import FormField from './FormField';
import StatusText from './StatusText';

export default function ChangePasswordSettings() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<keyof ChangePasswordInput>>({});
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // A double tap (or Enter plus a tap) runs this only once at a time.
  const runOnce = useRef(createSingleFlight()).current;

  async function save() {
    setStatus(null);
    const found = validateChangePassword({ currentPassword, newPassword, confirmPassword });
    setErrors(found);
    if (!hasNoErrors(found)) {
      return;
    }
    setSaving(true);
    try {
      const ok = await changePassword(currentPassword, newPassword);
      if (!ok) {
        setErrors({ currentPassword: 'Current password is wrong.' });
        setCurrentPassword('');
        return;
      }
      // Clear the boxes so no password stays on screen.
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatus('Password changed. Use the new password next time you log in.');
    } catch {
      setStatus(null);
      setErrors({ newPassword: 'Could not change the password.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <FormField
        label="Current password"
        value={currentPassword}
        onChangeText={setCurrentPassword}
        error={errors.currentPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <FormField
        label="New password"
        value={newPassword}
        onChangeText={setNewPassword}
        error={errors.newPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <FormField
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <StatusText text={status} />
      <AppButton
        label={saving ? 'Changing...' : 'Change password'}
        variant="primary"
        onPress={() => runOnce(save)}
        disabled={saving}
      />
    </>
  );
}
