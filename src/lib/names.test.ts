// Tests for the name helpers. Run with: npm test

import { getInitials } from './names';

test('getInitials uses the first letters of the first and last words', () => {
  expect(getInitials('Maria Santos')).toBe('MS');
  expect(getInitials('juan dela cruz')).toBe('JC');
  expect(getInitials('  Pedro  ')).toBe('P');
  expect(getInitials('')).toBe('?');
});
