// validation.ts — checks form input and returns error messages.
// Each function returns an object like { password: 'Password must be...' }.
// An empty object means everything is valid. Screens show each message in
// red under its field (rule in CLAUDE.md).

import { parsePesoToCents, parseQuantity } from './money';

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

// True when a validate function found no problems.
export function hasNoErrors(errors: object): boolean {
  return Object.keys(errors).length === 0;
}
