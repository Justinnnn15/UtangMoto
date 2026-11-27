// Tests for the money helpers. Run with: npm test

import { isPositiveWholeNumber, itemsTotalCents, lineTotalCents } from './money';

test('line total is quantity x unit price, in centavos', () => {
  expect(lineTotalCents(3, 1250)).toBe(3750); // 3 x ₱12.50 = ₱37.50
});

test('grand total adds every line, with no rounding errors', () => {
  // 10 items at ₱0.10 each: with decimal pesos this would be 0.9999999999999999
  const items = Array.from({ length: 10 }, () => ({ quantity: 1, unitPriceCents: 10 }));
  expect(itemsTotalCents(items)).toBe(100);
  expect(itemsTotalCents([])).toBe(0);
});

test('isPositiveWholeNumber only accepts whole numbers above 0', () => {
  expect(isPositiveWholeNumber(1)).toBe(true);
  expect(isPositiveWholeNumber(0)).toBe(false);
  expect(isPositiveWholeNumber(-5)).toBe(false);
  expect(isPositiveWholeNumber(1.5)).toBe(false);
  expect(isPositiveWholeNumber(NaN)).toBe(false);
});
