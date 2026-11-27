// Tests for the date helpers. Run with: npm test

import { formatDate, isValidISODate, parseISODate, todayISO } from './dates';

// Run these tests in Philippine time, whatever the computer's own setting.
process.env.TZ = 'Asia/Manila';

describe('todayISO', () => {
  test('formats the local date as YYYY-MM-DD with leading zeros', () => {
    // new Date(year, monthIndex, day, hour) uses the computer's local time.
    expect(todayISO(new Date(2026, 0, 5, 7, 0))).toBe('2026-01-05');
  });

  test('early morning still gives today, not yesterday', () => {
    // 7:00 am local. In the Philippines that is 11:00 pm the day before in
    // UTC, which is the mistake toISOString() would make.
    const sevenAm = new Date(2026, 10, 27, 7, 0);
    expect(todayISO(sevenAm)).toBe('2026-11-27');
    expect(sevenAm.toISOString().slice(0, 10)).toBe('2026-11-26'); // the wrong way
  });
});

describe('isValidISODate', () => {
  test('accepts real dates', () => {
    expect(isValidISODate('2026-11-27')).toBe(true);
    expect(isValidISODate('2028-02-29')).toBe(true); // leap year
  });

  test('rejects impossible dates and wrong formats', () => {
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('27/11/2026')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });
});

describe('formatDate', () => {
  test('shows dates like Nov 27, 2026', () => {
    expect(formatDate('2026-11-27')).toBe('Nov 27, 2026');
    expect(formatDate('2027-01-05')).toBe('Jan 5, 2027');
  });
});

test('parseISODate gives local midnight, and todayISO turns it back', () => {
  const date = parseISODate('2026-12-05');
  expect(date.getHours()).toBe(0);
  expect(todayISO(date)).toBe('2026-12-05');
});
