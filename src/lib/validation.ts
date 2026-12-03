// validation.ts — checks form input and returns error messages.
// Each function returns an object like { password: 'Password must be...' }.
// An empty object means everything is valid. Screens show each message in
// red under its field (rule in CLAUDE.md).

import { formatPeso, parsePesoToCents, parseQuantity } from './money';

export type FormErrors<Field extends string> = Partial<Record<Field, string>>;

export const MIN_PASSWORD_LENGTH = 6;

export type SignUpInput = {
  storeName: string;
  username: string;
  password: string;
  confirmPassword: string;
};

export function validateSignUp(input: SignUpInput): FormErrors<keyof SignUpInput> {
  const errors: FormErrors<keyof SignUpInput> = {};
  if (input.storeName.trim() === '') {
    errors.storeName = 'Store name is required.';
  }
  if (input.username.trim() === '') {
    errors.username = 'Username is required.';
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export type LoginInput = {
  username: string;
  password: string;
};

export function validateLogin(input: LoginInput): FormErrors<keyof LoginInput> {
  const errors: FormErrors<keyof LoginInput> = {};
  if (input.username.trim() === '') {
    errors.username = 'Username is required.';
  }
  if (input.password === '') {
    errors.password = 'Password is required.';
  }
  return errors;
}

export type CustomerFormInput = {
  name: string;
  address: string;
};

export function validateCustomer(input: CustomerFormInput): FormErrors<keyof CustomerFormInput> {
  const errors: FormErrors<keyof CustomerFormInput> = {};
  if (input.name.trim() === '') {
    errors.name = 'Name is required.';
  }
  if (input.address.trim() === '') {
    errors.address = 'Address is required.';
  }
  return errors;
}

// --- New utang form ---

// One item row exactly as typed (all text).
export type ItemRowInput = {
  itemName: string;
  quantity: string;
  unitPrice: string; // pesos, e.g. '12.50'
};

export type ItemRowErrors = FormErrors<keyof ItemRowInput>;

export type UtangFormCheck = {
  rowErrors: ItemRowErrors[]; // one entry per row, same order
  promisedDateError?: string;
  // The items turned into numbers, or null if anything is wrong.
  items: { itemName: string; quantity: number; unitPriceCents: number }[] | null;
};

export function validateUtangForm(
  rows: ItemRowInput[],
  promisedDate: string | null, // 'YYYY-MM-DD', or null if not chosen yet
  today: string, // 'YYYY-MM-DD'
): UtangFormCheck {
  const rowErrors = rows.map((row) => {
    const errors: ItemRowErrors = {};
    if (row.itemName.trim() === '') {
      errors.itemName = 'Item name is required.';
    }
    const quantity = parseQuantity(row.quantity);
    if (row.quantity.trim() === '') {
      errors.quantity = 'Quantity is required.';
    } else if (quantity === null || quantity <= 0) {
      errors.quantity = 'Quantity must be a whole number more than 0.';
    }
    const price = parsePesoToCents(row.unitPrice);
    if (row.unitPrice.trim() === '') {
      errors.unitPrice = 'Price is required.';
    } else if (price === null || price <= 0) {
      errors.unitPrice = 'Price must be more than 0, like 12.50.';
    }
    return errors;
  });

  let promisedDateError: string | undefined;
  if (promisedDate === null) {
    promisedDateError = 'Choose the date the customer promised to pay.';
  } else if (promisedDate < today) {
    // 'YYYY-MM-DD' strings compare correctly as text.
    promisedDateError = 'The promised date cannot be in the past.';
  }

  const allRowsOk = rowErrors.every((errors) => hasNoErrors(errors));
  const items =
    allRowsOk && promisedDateError === undefined
      ? rows.map((row) => ({
          itemName: row.itemName.trim(),
          // Safe to use "!" here: every row passed the checks above.
          quantity: parseQuantity(row.quantity)!,
          unitPriceCents: parsePesoToCents(row.unitPrice)!,
        }))
      : null;

  return { rowErrors, promisedDateError, items };
}

// --- Record payment form ---

export type PaymentFormCheck = {
  amountError?: string;
  dateError?: string;
  amountCents: number | null; // the amount as centavos, or null if anything is wrong
};

export function validatePaymentForm(
  amountText: string,
  date: string | null, // 'YYYY-MM-DD'
  balanceCents: number,
  today: string,
): PaymentFormCheck {
  let amountError: string | undefined;
  const amount = parsePesoToCents(amountText);
  if (amountText.trim() === '') {
    amountError = 'Amount is required.';
  } else if (amount === null || amount <= 0) {
    amountError = 'Amount must be more than 0, like 50.00.';
  } else if (amount > balanceCents) {
    amountError = `Payment cannot be more than the balance (${formatPeso(balanceCents)}).`;
  }

  let dateError: string | undefined;
  if (date === null) {
    dateError = 'Choose the payment date.';
  } else if (date > today) {
    dateError = 'The payment date cannot be in the future.';
  }

  const ok = amountError === undefined && dateError === undefined;
  return { amountError, dateError, amountCents: ok ? amount : null };
}

// --- Correction form ---

export type CorrectionDirection = 'add' | 'subtract';

export type CorrectionFormCheck = {
  directionError?: string;
  amountError?: string;
  reasonError?: string;
  // Signed centavos: positive adds to the balance, negative lowers it.
  amountCents: number | null;
};

export function validateCorrectionForm(
  direction: CorrectionDirection | null,
  amountText: string,
  reason: string,
  balanceCents: number,
): CorrectionFormCheck {
  const directionError =
    direction === null ? 'Choose whether to add to or subtract from the balance.' : undefined;

  let amountError: string | undefined;
  const amount = parsePesoToCents(amountText);
  if (amountText.trim() === '') {
    amountError = 'Amount is required.';
  } else if (amount === null || amount <= 0) {
    amountError = 'Amount must be more than 0, like 20.00.';
  } else if (direction === 'subtract' && amount > balanceCents) {
    // Same idea as "no payment above the balance": never below ₱0.00.
    amountError = `This would make the balance less than ₱0.00 (balance is ${formatPeso(balanceCents)}).`;
  }

  const reasonError = reason.trim() === '' ? 'A reason is required.' : undefined;

  const ok = !directionError && !amountError && !reasonError;
  return {
    directionError,
    amountError,
    reasonError,
    amountCents: ok ? (direction === 'subtract' ? -amount! : amount!) : null,
  };
}

// --- Settings ---

export function validateStoreName(storeName: string): string | undefined {
  return storeName.trim() === '' ? 'Store name is required.' : undefined;
}

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function validateChangePassword(
  input: ChangePasswordInput,
): FormErrors<keyof ChangePasswordInput> {
  const errors: FormErrors<keyof ChangePasswordInput> = {};
  if (input.currentPassword === '') {
    errors.currentPassword = 'Enter your current password.';
  }
  if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (input.confirmPassword !== input.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

// --- Forgot password (recovery code) ---

// A new password typed twice (Forgot password with the phone lock).
export type NewPasswordInput = {
  newPassword: string;
  confirmPassword: string;
};

export function validateNewPassword(input: NewPasswordInput): FormErrors<keyof NewPasswordInput> {
  const errors: FormErrors<keyof NewPasswordInput> = {};
  if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (input.confirmPassword !== input.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export type RecoveryResetInput = NewPasswordInput & {
  recoveryCode: string;
};

export function validateRecoveryReset(
  input: RecoveryResetInput,
): FormErrors<keyof RecoveryResetInput> {
  const errors: FormErrors<keyof RecoveryResetInput> = validateNewPassword(input);
  // 8 letters/digits; spaces and dashes don't count.
  if (input.recoveryCode.replace(/[\s-]/g, '').length !== 8) {
    errors.recoveryCode = 'The recovery code has 8 letters and numbers, like K7QM-3RXP.';
  }
  return errors;
}

// True when a validate function found no problems.
export function hasNoErrors(errors: object): boolean {
  return Object.keys(errors).length === 0;
}
