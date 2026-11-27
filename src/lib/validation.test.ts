// Tests for the sign-up and log-in checks. Run with: npm test

import { hasNoErrors, validateCustomer, validateLogin, validateSignUp } from './validation';

const good = {
  storeName: "Aling Test's Store",
  username: 'testowner',
  password: 'secret1',
  confirmPassword: 'secret1',
};

describe('validateSignUp', () => {
  test('valid input has no errors', () => {
    expect(hasNoErrors(validateSignUp(good))).toBe(true);
  });

  test('empty or blank store name and username are required', () => {
    const errors = validateSignUp({ ...good, storeName: '   ', username: '' });
    expect(errors.storeName).toBeDefined();
    expect(errors.username).toBeDefined();
  });

  test('password must be at least 6 characters', () => {
    expect(validateSignUp({ ...good, password: '12345', confirmPassword: '12345' }).password)
      .toBeDefined();
    expect(validateSignUp({ ...good, password: '123456', confirmPassword: '123456' }).password)
      .toBeUndefined();
  });

  test('confirm password must match', () => {
    expect(validateSignUp({ ...good, confirmPassword: 'secret2' }).confirmPassword).toBeDefined();
  });
});

describe('validateLogin', () => {
  test('both fields are required', () => {
    const errors = validateLogin({ username: ' ', password: '' });
    expect(errors.username).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  test('filled fields pass (the password itself is checked later)', () => {
    expect(hasNoErrors(validateLogin({ username: 'testowner', password: 'x' }))).toBe(true);
  });
});

describe('validateCustomer', () => {
  test('name and address are required', () => {
    const errors = validateCustomer({ name: '  ', address: '' });
    expect(errors.name).toBeDefined();
    expect(errors.address).toBeDefined();
  });

  test('filled name and address pass', () => {
    expect(hasNoErrors(validateCustomer({ name: 'Test Customer', address: 'Test Street' }))).toBe(true);
  });
});
