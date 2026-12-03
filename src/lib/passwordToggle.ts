// passwordToggle.ts — the eye button inside password fields.
// While the password is hidden, the button offers to show it (open eye);
// while it is visible, the button offers to hide it (crossed-out eye).
// The label is what TalkBack reads, so it says what tapping will do.

export type PasswordToggle = {
  icon: 'eye-outline' | 'eye-off-outline'; // Ionicons names
  label: 'Show password' | 'Hide password';
};

export function passwordToggle(hidden: boolean): PasswordToggle {
  return hidden
    ? { icon: 'eye-outline', label: 'Show password' }
    : { icon: 'eye-off-outline', label: 'Hide password' };
}
