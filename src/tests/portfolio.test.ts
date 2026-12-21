import { describe, expect, it } from "vitest";
import type { Holding, PriceCacheEntry } from "@/db/schema";
import { normalizeQuote } from "@/lib/market-data/types";
import { isStale, lookupFxRate, summarizePortfolio, valueHolding } from "@/lib/portfolio";

const now = new Date("2026-12-21T12:00:00Z");
const holding = (over: Partial<Holding> = {}): Holding => ({
  id: 1, symbol: "AAA", displayName: null, shares: 10, avgCostScaled: 1_000_000, currency: "USD",
  currencyLocked: false, manualPriceScaled: null, notes: null, createdAt: "", updatedAt: "", ...over,
});
const cache = (over: Partial<PriceCacheEntry> = {}): PriceCacheEntry => ({
  symbol: "AAA", closePriceScaled: 1_500_000, prevCloseScaled: 1_400_000, currency: "USD",
  priceDate: "2026-12-18", fetchedAt: "2026-12-21T11:00:00Z", provider: "yahoo", lastError: null, ...over,
});

describe("valueHolding", () => {
  it("computes value, P&L and daily change", () => {
    const h = valueHolding(holding(), cache(), {}, "USD", 12, now);
    expect(h.marketValueBaseCents).toBe(150000);
    expect(h.costBasisBaseCents).toBe(100000);
    expect(h.unrealizedPnlBaseCents).toBe(50000);
    expect(h.unrealizedPnlPct).toBe(50);
    expect(h.dailyChangeBaseCents).toBe(10000);
    expect(h.dailyChangePct).toBeCloseTo(7.1429, 3);
    expect(h.stale).toBe(false);
  });

  it("leaves P&L empty without a cost basis", () => {
    const h = valueHolding(holding({ avgCostScaled: null }), cache(), {}, "USD", 12, now);
    expect(h.unrealizedPnlBaseCents).toBeNull();
    expect(h.unrealizedPnlPct).toBeNull();
  });

  it("converts with a direct or inverse FX rate", () => {
    const eur = holding({ currency: "EUR" });
    const quote = cache({ currency: "EUR" });
    expect(valueHolding(eur, quote, { EUR_USD: 1.1 }, "USD", 12, now).marketValueBaseCents).toBe(165000);
    expect(valueHolding(eur, quote, { USD_EUR: 0.8 }, "USD", 12, now).marketValueBaseCents).toBe(187500);
  });

  it("flags a missing rate instead of assuming 1", () => {
    const h = valueHolding(holding({ currency: "EUR" }), cache({ currency: "EUR" }), {}, "USD", 12, now);
    expect(h.missingFx).toBe(true);
    expect(h.marketValueBaseCents).toBeNull();
    expect(h.marketValueNativeCents).toBe(150000);
    expect(lookupFxRate({}, "EUR", "USD")).toBeNull();
  });

  it("converts price and cost separately when their currencies differ", () => {
    const h = valueHolding(holding({ currency: "USD", currencyLocked: true }), cache({ currency: "EUR" }), { EUR_USD: 2 }, "USD", 12, now);
    expect(h.marketValueBaseCents).toBe(300000);
    expect(h.costBasisBaseCents).toBe(100000);
  });

  it("prefers a manual price and drops daily change", () => {
    const h = valueHolding(holding({ manualPriceScaled: 2_000_000 }), cache(), {}, "USD", 12, now);
    expect(h.source).toBe("manual");
    expect(h.marketValueBaseCents).toBe(200000);
    expect(h.dailyChangeBaseCents).toBeNull();
  });

  it("marks old or failing prices stale", () => {
    expect(valueHolding(holding(), cache({ lastError: "rate limited" }), {}, "USD", 12, now).stale).toBe(true);
    expect(valueHolding(holding(), cache({ fetchedAt: "2026-12-20T00:00:00Z" }), {}, "USD", 12, now).stale).toBe(true);
    expect(isStale(null, 12, now)).toBe(true);
  });

  it("has no value without any price", () => {
    const h = valueHolding(holding(), undefined, {}, "USD", 12, now);
    expect(h.source).toBeNull();
    expect(h.marketValueBaseCents).toBeNull();
  });
});

describe("summarizePortfolio", () => {
  const views = [
    valueHolding(holding(), cache(), {}, "USD", 12, now),
    valueHolding(holding({ id: 2, shares: 3, avgCostScaled: null }), cache(), {}, "USD", 12, now),
    valueHolding(holding({ id: 3, shares: 7 }), cache(), {}, "USD", 12, now),
  ];

  it("totals and weights to 100%", () => {
    const { holdings, summary } = summarizePortfolio(views);
    expect(summary.totalValueCents).toBe(300000);
    expect(summary.totalCostCents).toBe(170000);
    expect(summary.totalPnlCents).toBe(85000);
    expect(summary.totalDailyChangeCents).toBe(20000);
    expect(summary.totalDailyChangePct).toBeCloseTo((20000 / 280000) * 100);
    expect(holdings.reduce((s, h) => s + h.allocationPct!, 0)).toBeCloseTo(100);
    expect(summary.complete).toBe(true);
  });

  it("is incomplete when a position cannot be valued", () => {
    const missing = valueHolding(holding({ id: 4 }), undefined, {}, "USD", 12, now);
    const { summary } = summarizePortfolio([...views, missing]);
    expect(summary.complete).toBe(false);
    expect(summary.missingPriceCount).toBe(1);
  });
});

describe("normalizeQuote", () => {
  const quote = { symbol: "X", closePrice: 250, previousClose: 200, priceDate: "2026-12-18", provider: "yahoo" as const };
  it("converts pence to pounds but leaves pounds alone", () => {
    expect(normalizeQuote({ ...quote, currency: "GBp" })).toMatchObject({ currency: "GBP", closePrice: 2.5, previousClose: 2 });
    expect(normalizeQuote({ ...quote, currency: "GBP" })).toMatchObject({ currency: "GBP", closePrice: 250 });
  });
});
