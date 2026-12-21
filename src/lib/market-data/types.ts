export type ProviderName = "yahoo" | "twelvedata";

export interface QuoteResult {
  symbol: string;
  displayName?: string;
  closePrice: number; // latest daily close (or regular market price if after close)
  previousClose?: number; // prior trading day's close
  currency: string; // ISO 4217 e.g. 'USD', 'EUR'
  priceDate: string; // YYYY-MM-DD
  provider: ProviderName;
}

export interface MarketDataProvider {
  name: ProviderName;
  getQuote(symbol: string): Promise<QuoteResult>;
  getFxRate(from: string, to: string): Promise<number>;
}

export const REQUEST_TIMEOUT_MS = 10_000;

// Some exchanges quote in 1/100 of the currency (London in pence, etc.).
// The casing matters: "GBp" is pence while "GBP" is pounds.
const MINOR_UNITS: Record<string, string> = { GBp: "GBP", GBX: "GBP", ZAc: "ZAR", ZAC: "ZAR", ILA: "ILS" };

export function normalizeQuote(quote: QuoteResult): QuoteResult {
  const major = MINOR_UNITS[quote.currency];
  if (!major) return { ...quote, currency: quote.currency.toUpperCase() };
  return {
    ...quote,
    currency: major,
    closePrice: quote.closePrice / 100,
    previousClose: quote.previousClose === undefined ? undefined : quote.previousClose / 100,
  };
}
