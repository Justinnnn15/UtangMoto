// money.ts — money math in whole centavos.
// We never use pesos with decimals for math: 0.1 + 0.2 is 0.30000000000000004
// in JavaScript, but 10 + 20 is always exactly 30 centavos.
// (Formatting like ₱1,250.00 is added with the screens that show money.)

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
