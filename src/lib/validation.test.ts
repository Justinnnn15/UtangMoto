// Tests for the form checks. Run with: npm test

import {
  hasNoErrors,
  validateCustomer,
  validateChangePassword,
  validateCorrectionForm,
  validateLogin,
  validateNewPassword,
  validatePaymentForm,
  validateRecoveryReset,
  validateSignUp,
  validateStoreName,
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

describe('validatePaymentForm', () => {
  const TODAY = '2026-11-27';
  const BALANCE = 50000; // ₱500.00

  test('a valid payment gives the amount in centavos', () => {
    expect(validatePaymentForm('120.50', TODAY, BALANCE, TODAY)).toEqual({
      amountError: undefined,
      dateError: undefined,
      amountCents: 12050,
    });
  });

  test('paying the exact balance is allowed', () => {
    expect(validatePaymentForm('500', TODAY, BALANCE, TODAY).amountCents).toBe(50000);
  });

  test('more than the balance, 0, empty and nonsense are rejected', () => {
    expect(validatePaymentForm('500.01', TODAY, BALANCE, TODAY).amountError).toContain('₱500.00');
    expect(validatePaymentForm('0', TODAY, BALANCE, TODAY).amountError).toBeDefined();
    expect(validatePaymentForm('', TODAY, BALANCE, TODAY).amountError).toBeDefined();
    expect(validatePaymentForm('abc', TODAY, BALANCE, TODAY).amountCents).toBeNull();
  });

  test('a missing or future date is rejected; a past date is fine', () => {
    expect(validatePaymentForm('100', null, BALANCE, TODAY).dateError).toBeDefined();
    expect(validatePaymentForm('100', '2026-11-28', BALANCE, TODAY).dateError).toBeDefined();
    expect(validatePaymentForm('100', '2026-11-01', BALANCE, TODAY).amountCents).toBe(10000);
  });
});

describe('validateCorrectionForm', () => {
  const BALANCE = 30000; // ₱300.00

  test('"add" gives a positive amount and "subtract" a negative one', () => {
    expect(validateCorrectionForm('add', '20', 'Missed an item', BALANCE).amountCents).toBe(2000);
    expect(validateCorrectionForm('subtract', '20', 'Overcharged', BALANCE).amountCents).toBe(-2000);
  });

  test('direction, amount and reason are all required', () => {
    const check = validateCorrectionForm(null, '', '  ', BALANCE);
    expect(check.directionError).toBeDefined();
    expect(check.amountError).toBeDefined();
    expect(check.reasonError).toBeDefined();
    expect(check.amountCents).toBeNull();
  });

  test('cannot subtract more than the balance, but adding any amount is fine', () => {
    expect(validateCorrectionForm('subtract', '300.01', 'x', BALANCE).amountError).toBeDefined();
    expect(validateCorrectionForm('subtract', '300', 'x', BALANCE).amountCents).toBe(-30000);
    expect(validateCorrectionForm('add', '1000', 'x', BALANCE).amountCents).toBe(100000);
  });
});

describe('settings checks', () => {
  test('store name is required', () => {
    expect(validateStoreName('  ')).toBeDefined();
    expect(validateStoreName('Test Store')).toBeUndefined();
  });

  test('change password: current required, new at least 6, confirm must match', () => {
    const errors = validateChangePassword({ currentPassword: '', newPassword: '123', confirmPassword: '124' });
    expect(errors.currentPassword).toBeDefined();
    expect(errors.newPassword).toBeDefined();
    expect(errors.confirmPassword).toBeDefined();
    expect(
      hasNoErrors(
        validateChangePassword({ currentPassword: 'old123', newPassword: 'new456', confirmPassword: 'new456' }),
      ),
    ).toBe(true);
  });
});

describe('validateRecoveryReset (Forgot password)', () => {
  test('a code of 8 characters (dash and spaces ignored) and matching passwords pass', () => {
    expect(
      hasNoErrors(validateRecoveryReset({ recoveryCode: 'k7qm-3rxp', newPassword: 'new456', confirmPassword: 'new456' })),
    ).toBe(true);
    expect(
      hasNoErrors(validateRecoveryReset({ recoveryCode: 'K7QM 3RXP', newPassword: 'new456', confirmPassword: 'new456' })),
    ).toBe(true);
  });

  test('a short code, a short password or a mismatch are errors', () => {
    const errors = validateRecoveryReset({ recoveryCode: 'K7QM', newPassword: '123', confirmPassword: '124' });
    expect(errors.recoveryCode).toBeDefined();
    expect(errors.newPassword).toBeDefined();
    expect(errors.confirmPassword).toBeDefined();
  });
});

describe('validateNewPassword (Forgot password with phone lock)', () => {
  test('6+ characters typed the same twice pass', () => {
    expect(hasNoErrors(validateNewPassword({ newPassword: 'new456', confirmPassword: 'new456' }))).toBe(true);
  });

  test('too short or not matching are errors; no recovery code is asked for', () => {
    const errors = validateNewPassword({ newPassword: '123', confirmPassword: '124' });
    expect(errors.newPassword).toBeDefined();
    expect(errors.confirmPassword).toBeDefined();
    expect(Object.keys(errors)).not.toContain('recoveryCode');
  });
});
