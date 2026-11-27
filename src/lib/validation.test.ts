// Tests for the form checks. Run with: npm test

import {
  hasNoErrors,
  validateCustomer,
  validateLogin,
  validateSignUp,
  validateUtangForm,
} from './validation';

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

describe('validateUtangForm', () => {
  const TODAY = '2026-11-27';
  const rice = { itemName: 'Rice 1kg', quantity: '2', unitPrice: '55.50' };

  test('valid rows and a future date give the items as numbers', () => {
    const check = validateUtangForm([rice], '2026-12-05', TODAY);
    expect(check.promisedDateError).toBeUndefined();
    expect(check.items).toEqual([{ itemName: 'Rice 1kg', quantity: 2, unitPriceCents: 5550 }]);
  });

  test('today is allowed as the promised date', () => {
    expect(validateUtangForm([rice], TODAY, TODAY).items).not.toBeNull();
  });

  test('a past or missing promised date is an error', () => {
    expect(validateUtangForm([rice], '2026-11-26', TODAY).promisedDateError).toBeDefined();
    expect(validateUtangForm([rice], null, TODAY).promisedDateError).toBeDefined();
    expect(validateUtangForm([rice], null, TODAY).items).toBeNull();
  });

  test('each bad field gets its own message, on the right row', () => {
    const check = validateUtangForm(
      [rice, { itemName: ' ', quantity: '0', unitPrice: '-3' }],
      '2026-12-05',
      TODAY,
    );
    expect(check.rowErrors[0]).toEqual({});
    expect(check.rowErrors[1].itemName).toBeDefined();
    expect(check.rowErrors[1].quantity).toBeDefined();
    expect(check.rowErrors[1].unitPrice).toBeDefined();
    expect(check.items).toBeNull();
  });

  test('a quantity of 1.5 and a price of 0 are rejected', () => {
    const check = validateUtangForm([{ itemName: 'Egg', quantity: '1.5', unitPrice: '0' }], TODAY, TODAY);
    expect(check.rowErrors[0].quantity).toBeDefined();
    expect(check.rowErrors[0].unitPrice).toBeDefined();
  });
});
