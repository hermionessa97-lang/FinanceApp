import YahooFinance from "yahoo-finance2";
import { todayLocal } from "@/lib/dates";
import { normalizeQuote, REQUEST_TIMEOUT_MS, type MarketDataProvider, type QuoteResult } from "./types";

const client = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

async function fetchQuote(symbol: string) {
  const quote = await client.quote(
    symbol,
    {},
    { fetchOptions: { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) } },
  );
  if (!quote) throw new Error(`Symbol ${symbol} was not found`);
  return quote;
}

/** The trading date in the exchange's own timezone, not the server's. */
function tradingDate(time: Date | undefined, timeZone: string | undefined): string {
  if (!time) return todayLocal();
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
}

export const yahooProvider: MarketDataProvider = {
  name: "yahoo",

  async getQuote(symbol): Promise<QuoteResult> {
    const quote = await fetchQuote(symbol);
    const price = quote.regularMarketPrice ?? quote.regularMarketPreviousClose;
    if (!price || !quote.currency) throw new Error(`No price available for ${symbol}`);
    return normalizeQuote({
      symbol,
      displayName: quote.shortName ?? quote.longName,
      closePrice: price,
      previousClose: quote.regularMarketPreviousClose,
      currency: quote.currency,
      priceDate: tradingDate(quote.regularMarketTime, quote.exchangeTimezoneName),
      provider: "yahoo",
    });
  },

  async getFxRate(from, to) {
    const quote = await fetchQuote(`${from}${to}=X`);
    const rate = quote.regularMarketPrice ?? quote.regularMarketPreviousClose;
    if (!rate) throw new Error(`No exchange rate for ${from}/${to}`);
    return rate;
  },
};
