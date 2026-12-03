// BackupSettings.tsx — Settings → Backup:
//   "Back up data"         makes one JSON file and opens Android's share
//                          sheet so the owner can save it (Drive, Files...).
//   "Restore from backup"  picks a backup file, checks it, asks for the
//                          owner password, then replaces ALL data with it.

import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { exportBackup, readBackupFile, restoreBackup } from '@/db/backup';
import { LATEST_VERSION } from '@/db/schema';
import { useAuth } from '@/lib/AuthContext';
import { describeBackup, validateBackup, type BackupData } from '@/lib/backupFormat';
import { formatDate, localDateOf } from '@/lib/dates';
import { createSingleFlight } from '@/lib/tapGuards';
import { colors, fontSize } from '@/lib/theme';
import AppButton from './AppButton';
import PasswordConfirmModal from './PasswordConfirmModal';
import StatusText from './StatusText';

export default function BackupSettings() {
  const db = useSQLiteContext();
  const { logOut } = useAuth();
  const [busy, setBusy] = useState<'backup' | 'restore' | null>(null);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  // A checked backup waiting for the password; null = pop-up closed.
  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  // A double tap must not open two share sheets or two file pickers.
  const runOnce = useRef(createSingleFlight()).current;

  async function backUp() {
    setStatus(null);
    setBusy('backup');
    try {
      if (!(await Sharing.isAvailableAsync())) {
        setStatus({ text: 'Sharing is not available on this phone.', error: true });
        return;
      }
      const { uri, missingFiles } = await exportBackup(db);
      await Sharing.shareAsync(uri, {
        mimeType: 'application/json',
        dialogTitle: 'Save UtangMoto backup',
      });
      setStatus({
        text:
          'Backup file made. Keep it somewhere safe, like Google Drive.' +
          (missingFiles > 0 ? ` (${missingFiles} missing photo or signature files were skipped.)` : ''),
        error: false,
      });
    } catch {
      setStatus({ text: 'Could not make the backup. Please try again.', error: true });
    } finally {
      setBusy(null);
    }
  }

  async function chooseBackup() {
    setStatus(null);
    let result: DocumentPicker.DocumentPickerResult;
    try {
      result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', '*/*'], // some apps don't label .json files
        copyToCacheDirectory: true,
      });
    } catch {
      setStatus({ text: 'Could not open the file picker.', error: true });
      return;
    }
    if (result.canceled) {
      return;
    }
    setBusy('restore');
    try {
      const data = await readBackupFile(result.assets[0].uri);
      const check = validateBackup(data, LATEST_VERSION);
      if (!check.ok) {
        setStatus({ text: check.error, error: true }); // nothing was changed
        return;
      }
      setPendingBackup(check.backup); // opens the password pop-up
    } catch {
      setStatus({ text: 'This file is not an UtangMoto backup.', error: true });
    } finally {
      setBusy(null);
    }
  }

  // Runs only after PasswordConfirmModal has checked the password.
  async function restoreNow() {
    const backup = pendingBackup!;
    setPendingBackup(null);
    setBusy('restore');
    try {
      await restoreBackup(db, backup);
    } catch {
      setStatus({
        text: 'Restore failed. Your data was not changed.',
        error: true,
      });
      setBusy(null);
      return;
    }
    // The restore worked. The restored data may have a different owner
    // account, so log out; the app then shows Log in. (Kept apart from the
    // restore, so a log-out problem is never reported as a failed restore.)
    try {
      await logOut();
    } catch {
      setStatus({ text: 'Restore done. Please close and reopen the app, then log in.', error: false });
      setBusy(null);
    }
  }

  return (
    <>
      <Text style={styles.text}>
        The backup file contains customer names, addresses, photos and signatures. It is not
        encrypted, so keep it private.
      </Text>
      <AppButton label="Back up data" variant="secondary" onPress={() => runOnce(backUp)} disabled={busy !== null} />
      <AppButton
        label="Restore from backup"
        variant="danger"
        onPress={() => runOnce(chooseBackup)}
        disabled={busy !== null}
      />
      {busy ? (
        <ActivityIndicator
          color={colors.primary}
          accessibilityLabel={busy === 'backup' ? 'Making backup' : 'Restoring'}
        />
      ) : null}
      <StatusText text={status?.text ?? null} error={status?.error} />

      <PasswordConfirmModal
        visible={pendingBackup !== null}
        title="Restore this backup?"
        message={
          pendingBackup
            ? `Backup from ${formatDate(localDateOf(pendingBackup.createdAt))}: ${describeBackup(pendingBackup)}.\n\n` +
              'ALL current data on this phone will be replaced. Afterwards, log in with the owner account from the backup.'
            : ''
        }
        confirmLabel="Replace all data"
        danger
        onCancel={() => setPendingBackup(null)}
        onConfirmed={restoreNow}
      />
    </>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
});
