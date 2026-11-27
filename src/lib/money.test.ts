// Tests for the money helpers. Run with: npm test

import {
  formatPeso,
  isPositiveWholeNumber,
  itemsTotalCents,
  lineTotalCents,
  parsePesoToCents,
  parseQuantity,
} from './money';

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

test('formatPeso shows pesos with commas and two decimals', () => {
  expect(formatPeso(0)).toBe('₱0.00');
  expect(formatPeso(5)).toBe('₱0.05');
  expect(formatPeso(1250)).toBe('₱12.50');
  expect(formatPeso(125000)).toBe('₱1,250.00');
  expect(formatPeso(123456789)).toBe('₱1,234,567.89');
  expect(formatPeso(-500)).toBe('-₱5.00');
});

test('parsePesoToCents reads typed amounts without decimal math', () => {
  expect(parsePesoToCents('12')).toBe(1200);
  expect(parsePesoToCents('12.5')).toBe(1250);
  expect(parsePesoToCents('12.50')).toBe(1250);
  expect(parsePesoToCents('0.10')).toBe(10);
  expect(parsePesoToCents(' 1,250.00 ')).toBe(125000);
  expect(parsePesoToCents('0')).toBe(0); // a valid number; the form then says "more than 0"
});

test('parsePesoToCents rejects things that are not amounts', () => {
  expect(parsePesoToCents('')).toBeNull();
  expect(parsePesoToCents('abc')).toBeNull();
  expect(parsePesoToCents('-5')).toBeNull();
  expect(parsePesoToCents('1.234')).toBeNull();
  expect(parsePesoToCents('12.')).toBeNull();
  expect(parsePesoToCents('1.2.3')).toBeNull();
});

test('parseQuantity only accepts whole numbers', () => {
  expect(parseQuantity('3')).toBe(3);
  expect(parseQuantity(' 10 ')).toBe(10);
  expect(parseQuantity('0.5')).toBeNull();
  expect(parseQuantity('-1')).toBeNull();
  expect(parseQuantity('')).toBeNull();
});
