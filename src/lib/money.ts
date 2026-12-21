export const PRICE_SCALE = 10_000;

/**
 * Round half away from zero. `toPrecision(15)` first removes binary noise,
 * so 1.005 * 100 (100.49999999999999) rounds to 101.
 */
export function roundHalfAway(value: number): number {
  const rounded = Math.round(Number(Math.abs(value).toPrecision(15)));
  return value < 0 && rounded !== 0 ? -rounded : rounded;
}

const DECIMAL = /^(\d+(\.\d*)?|\.\d+)$/;

export function parseAmountToCents(input: string | number): number {
  if (typeof input === "string" && !DECIMAL.test(input.trim())) {
    throw new Error("Amount must be a positive number");
  }
  const value = Number(input);
  if (!Number.isFinite(value) || value <= 0) throw new Error("Amount must be a positive number");
  const cents = roundHalfAway(value * 100);
  if (cents <= 0) throw new Error("Amount must be at least 0.01");
  if (!Number.isSafeInteger(cents)) throw new Error("Amount is too large");
  return cents;
}

export function centsToNumber(cents: number): number {
  return cents / 100;
}

export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

/** Per-share prices keep up to 4 decimals. */
export function formatPrice(scaled: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 4,
  }).format(scaled / PRICE_SCALE);
}

export function formatPercent(pct: number, signed = false): string {
  const sign = signed && pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatSignedMoney(cents: number, currency: string): string {
  return `${cents > 0 ? "+" : ""}${formatMoney(cents, currency)}`;
}

export function priceScaledToNumber(scaled: number): number {
  return scaled / PRICE_SCALE;
}

export function numberToPriceScaled(val: number): number {
  return roundHalfAway(val * PRICE_SCALE);
}

export function computeMarketValueCents(shares: number, priceScaled: number, fxRate = 1): number {
  return roundHalfAway(shares * (priceScaled / PRICE_SCALE) * fxRate * 100);
}
