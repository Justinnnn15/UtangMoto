// recoveryCodeText.ts — how a recovery code is shown, copied and shared.
// Pure functions (no phone features), so they are easy to test.

// What the owner typed -> the plain code: capitals, no spaces or dashes.
// 'k7qm 3rxp' and 'K7QM-3RXP' both become 'K7QM3RXP'.
// (auth.ts uses this too, before hashing a typed code.)
export function normalizeRecoveryCode(typed: string): string {
  return typed.toUpperCase().replace(/[\s-]/g, '');
}

// 'K7QM-3RXP' -> ['K7QM', '3RXP']: the screen shows the two halves as
// separate groups, which are easier to read and copy onto paper.
export function splitRecoveryCode(code: string): [string, string] {
  const plain = normalizeRecoveryCode(code);
  return [plain.slice(0, 4), plain.slice(4)];
}

// The text that the Copy button puts on the clipboard: 'K7QM-3RXP'.
export function recoveryCodeForCopy(code: string): string {
  return splitRecoveryCode(code).join('-');
}

// The message for Android's share menu, e.g. when the owner sends the
// code to themselves. It says what the code is for, so it makes sense
// when found later in a chat or e-mail.
export function recoveryCodeShareMessage(code: string): string {
  return (
    `UtangMoto recovery code: ${recoveryCodeForCopy(code)}\n` +
    'If you forget your password, use this code on the Log in screen ("Forgot password?") to set a new one.'
  );
}

// The warning shown when the owner presses back on the recovery code
// screen without pressing Continue. The new code is already active (the
// old one no longer works) and can never be shown again.
export const RECOVERY_LEAVE_WARNING = {
  title: "You haven't saved your new code",
  message:
    'Leave anyway? This code is already active and cannot be shown again. ' +
    'Without it, you cannot reset a forgotten password.',
  buttons: { stay: 'Stay', leave: 'Leave anyway' },
};

// What TalkBack reads: one character at a time, so 'K7QM' is not read
// as a word. 'K7QM-3RXP' -> 'K 7 Q M, 3 R X P'.
export function recoveryCodeSpoken(code: string): string {
  return splitRecoveryCode(code)
    .map((half) => half.split('').join(' '))
    .join(', ');
}
