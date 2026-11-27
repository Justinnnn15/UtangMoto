// dates.ts — date helpers.
// Dates are stored as 'YYYY-MM-DD' text. Strings in that format sort and
// compare correctly as plain text: '2026-11-27' < '2026-12-01' is true.

// Adds a leading zero: 7 -> '07'.
function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

// Today's date on the phone, as 'YYYY-MM-DD'.
// We read the LOCAL year, month and day on purpose. new Date().toISOString()
// gives the UTC date, and the Philippines is UTC+8, so before 8:00 am it
// would still say yesterday.
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

// The exact moment something was saved, for created_at columns.
// This one is UTC on purpose: it's a timestamp, not a calendar date.
export function nowTimestamp(): string {
  return new Date().toISOString();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-11-27' -> 'Nov 27, 2026' (the display format in CLAUDE.md).
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

// '2026-11-27' -> a Date at midnight on that day, in local time
// (the date picker needs a Date object).
export function parseISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// A saved timestamp (created_at) -> the phone's local date, 'YYYY-MM-DD'.
// Used for corrections, which have no separate date column.
export function localDateOf(timestamp: string): string {
  return todayISO(new Date(timestamp));
}

// True if the text is a real calendar date in 'YYYY-MM-DD' form.
// '2026-02-30' is rejected because February has no 30th.
export function isValidISODate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
