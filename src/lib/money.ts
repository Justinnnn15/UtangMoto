// money.ts — money math in whole centavos.
// We never use pesos with decimals for math: 0.1 + 0.2 is 0.30000000000000004
// in JavaScript, but 10 + 20 is always exactly 30 centavos.

// Shows centavos as pesos: 125000 -> '₱1,250.00', -500 -> '-₱5.00'.
// Built by hand (no toLocaleString) so it looks the same on every phone.
export function formatPeso(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const pesos = Math.floor(abs / 100);
  const centavos = abs % 100;
  // Puts a comma before every group of 3 digits counted from the right.
  const pesosWithCommas = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}₱${pesosWithCommas}.${String(centavos).padStart(2, '0')}`;
}

// Line total for one item row: quantity x unit price.
export function lineTotalCents(quantity: number, unitPriceCents: number): number {
  return quantity * unitPriceCents;
}

// Grand total of several item rows.
export function itemsTotalCents(
  items: { quantity: number; unitPriceCents: number }[],
): number {
  return items.reduce((sum, item) => sum + lineTotalCents(item.quantity, item.unitPriceCents), 0);
}

// True for a whole number above zero, e.g. a quantity or an amount in centavos.
export function isPositiveWholeNumber(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}
