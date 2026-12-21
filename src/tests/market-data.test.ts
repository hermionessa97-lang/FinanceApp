import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db";
import { fxRates, holdings, portfolioSnapshots, priceCache } from "@/db/schema";
import { loadPortfolio, refreshPortfolioPrices } from "@/lib/market-data/service";
import type { MarketDataProvider } from "@/lib/market-data/types";

let db: Db;
const working: MarketDataProvider = {
  name: "yahoo",
  getQuote: async (symbol) => ({
    symbol, displayName: "Acme", closePrice: 100, previousClose: 90,
    currency: "EUR", priceDate: "2026-12-18", provider: "yahoo",
  }),
  getFxRate: async () => 1.2,
};
const down: MarketDataProvider = {
  name: "yahoo",
  getQuote: async () => { throw new Error("rate limited"); },
  getFxRate: async () => { throw new Error("rate limited"); },
};

beforeEach(() => {
  db = openDb(":memory:");
  migrate(db, { migrationsFolder: "./drizzle" });
  db.insert(holdings).values({ symbol: "ACME", shares: 2, createdAt: "", updatedAt: "" }).run();
});

describe("refreshPortfolioPrices", () => {
  it("caches the price, syncs currency and name, fetches FX and snapshots", async () => {
    const result = await refreshPortfolioPrices({ db, provider: working });
    expect(result).toEqual({ updated: 1, skipped: 0, failed: [] });
    expect(db.select().from(holdings).get()).toMatchObject({ currency: "EUR", displayName: "Acme" });
    expect(db.select().from(fxRates).get()).toMatchObject({ pair: "EUR_USD", rate: 1.2 });
    expect(db.select().from(portfolioSnapshots).get()?.totalValueCents).toBe(24000);
    expect((await refreshPortfolioPrices({ db, provider: working })).skipped).toBe(1);
  });

  it("keeps the last price when the provider fails", async () => {
    await refreshPortfolioPrices({ db, provider: working });
    const result = await refreshPortfolioPrices({ db, provider: down, force: true });
    expect(result.failed.map((f) => f.symbol)).toEqual(["ACME", "EUR/USD"]);
    expect(db.select().from(priceCache).get()).toMatchObject({ closePriceScaled: 1_000_000, lastError: "rate limited" });
    expect(db.select().from(fxRates).get()?.rate).toBe(1.2);
    expect(loadPortfolio(db).holdings[0].stale).toBe(true);
  });

  it("does not overwrite a manual FX rate or a locked currency", async () => {
    db.update(holdings).set({ currency: "GBP", currencyLocked: true }).run();
    db.insert(fxRates).values({ pair: "EUR_USD", rate: 2, isManual: true, fetchedAt: "2020-01-01T00:00:00Z" }).run();
    await refreshPortfolioPrices({ db, provider: working, force: true });
    expect(db.select().from(holdings).get()?.currency).toBe("GBP");
    expect(loadPortfolio(db).holdings[0].marketValueBaseCents).toBe(40000);
  });

  it("times out a hung request and writes no snapshot", async () => {
    const hung = { ...working, getQuote: () => new Promise<never>(() => {}) };
    const result = await refreshPortfolioPrices({ db, provider: hung, timeoutMs: 10 });
    expect(result.failed[0].error).toMatch(/timed out/);
    expect(db.select().from(portfolioSnapshots).all()).toHaveLength(0);
  });
});
