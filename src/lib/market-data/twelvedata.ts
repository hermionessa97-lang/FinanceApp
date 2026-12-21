import { todayLocal } from "@/lib/dates";
import { normalizeQuote, REQUEST_TIMEOUT_MS, type MarketDataProvider, type QuoteResult } from "./types";

type Response_ = {
  status?: string;
  message?: string;
  name?: string;
  currency?: string;
  datetime?: string;
  close?: string;
  previous_close?: string;
  rate?: number | string;
};

async function request(path: string, params: Record<string, string>): Promise<Response_> {
  const apikey = process.env.TWELVE_DATA_API_KEY;
  if (!apikey) throw new Error("TWELVE_DATA_API_KEY is not set");
  const url = new URL(`https://api.twelvedata.com/${path}`);
  url.search = new URLSearchParams({ ...params, apikey }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), cache: "no-store" });
  const data = (await response.json().catch(() => ({}))) as Response_;
  if (!response.ok || data.status === "error") {
    throw new Error(data.message ?? `Twelve Data request failed (${response.status})`);
  }
  return data;
}

export const twelveDataProvider: MarketDataProvider = {
  name: "twelvedata",

  async getQuote(symbol): Promise<QuoteResult> {
    const data = await request("quote", { symbol });
    const close = Number(data.close);
    if (!(close > 0) || !data.currency) throw new Error(`No price available for ${symbol}`);
    const previous = Number(data.previous_close);
    return normalizeQuote({
      symbol,
      displayName: data.name,
      closePrice: close,
      previousClose: previous > 0 ? previous : undefined,
      currency: data.currency,
      priceDate: data.datetime?.slice(0, 10) ?? todayLocal(),
      provider: "twelvedata",
    });
  },

  async getFxRate(from, to) {
    const data = await request("exchange_rate", { symbol: `${from}/${to}` });
    const rate = Number(data.rate);
    if (!(rate > 0)) throw new Error(`No exchange rate for ${from}/${to}`);
    return rate;
  },
};
