// validation.ts — checks form input and returns error messages.
// Each function returns an object like { password: 'Password must be...' }.
// An empty object means everything is valid. Screens show each message in
// red under its field (rule in CLAUDE.md).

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

// True when a validate function found no problems.
export function hasNoErrors(errors: object): boolean {
  return Object.keys(errors).length === 0;
}
