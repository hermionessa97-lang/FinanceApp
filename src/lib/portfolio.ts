import type { FxRate, Holding, PriceCacheEntry } from "@/db/schema";
import { computeMarketValueCents } from "./money";

export type PriceSource = "manual" | "cache" | null;

export function isStale(fetchedAt: string | null | undefined, ttlHours: number, now = new Date()): boolean {
  if (!fetchedAt) return true;
  const age = now.getTime() - new Date(fetchedAt).getTime();
  return !Number.isFinite(age) || age > ttlHours * 3_600_000;
}

export type FxTable = Record<string, number>;

export const toFxTable = (rows: Pick<FxRate, "pair" | "rate">[]): FxTable =>
  Object.fromEntries(rows.map((r) => [r.pair, r.rate]));

/** `null` means unknown. Never assume 1 for a foreign currency. */
export function lookupFxRate(table: FxTable, from: string, base: string): number | null {
  if (from === base) return 1;
  const direct = table[`${from}_${base}`];
  if (direct > 0) return direct;
  const inverse = table[`${base}_${from}`];
  return inverse > 0 ? 1 / inverse : null;
}

export type HoldingView = Holding & {
  priceScaled: number | null;
  prevCloseScaled: number | null;
  priceCurrency: string;
  source: PriceSource;
  stale: boolean;
  priceDate: string | null;
  fetchedAt: string | null;
  lastError: string | null;
  fxRate: number | null;
  missingFx: boolean;
  marketValueNativeCents: number | null;
  marketValueBaseCents: number | null;
  costBasisBaseCents: number | null;
  unrealizedPnlBaseCents: number | null;
  unrealizedPnlPct: number | null;
  dailyChangeBaseCents: number | null;
  dailyChangePct: number | null;
  allocationPct: number | null;
};

export function valueHolding(
  holding: Holding,
  cache: PriceCacheEntry | undefined,
  fx: FxTable,
  baseCurrency: string,
  ttlHours: number,
  now = new Date(),
): HoldingView {
  const manual = holding.manualPriceScaled;
  const source: PriceSource = manual !== null ? "manual" : cache ? "cache" : null;
  const priceScaled = manual ?? cache?.closePriceScaled ?? null;
  // A fetched price is in the quote's currency; typed-in prices are in the holding's.
  const priceCurrency = source === "cache" ? cache!.currency : holding.currency;
  const fxRate = lookupFxRate(fx, priceCurrency, baseCurrency);
  const costFx = lookupFxRate(fx, holding.currency, baseCurrency);

  const value = (scaled: number | null, rate: number | null) =>
    scaled === null || rate === null ? null : computeMarketValueCents(holding.shares, scaled, rate);

  const marketValueBaseCents = value(priceScaled, fxRate);
  const costBasisBaseCents = value(holding.avgCostScaled, costFx);
  const pnl =
    marketValueBaseCents === null || costBasisBaseCents === null
      ? null
      : marketValueBaseCents - costBasisBaseCents;
  const prevClose = source === "cache" ? cache!.prevCloseScaled : null;

  return {
    ...holding,
    priceScaled,
    prevCloseScaled: prevClose,
    priceCurrency,
    source,
    stale: source === "cache" && (isStale(cache!.fetchedAt, ttlHours, now) || cache!.lastError !== null),
    priceDate: source === "cache" ? cache!.priceDate : null,
    fetchedAt: cache?.fetchedAt ?? null,
    lastError: cache?.lastError ?? null,
    fxRate,
    missingFx: fxRate === null || (holding.avgCostScaled !== null && costFx === null),
    marketValueNativeCents: value(priceScaled, 1),
    marketValueBaseCents,
    costBasisBaseCents,
    unrealizedPnlBaseCents: pnl,
    unrealizedPnlPct: pnl === null || !costBasisBaseCents ? null : (pnl / costBasisBaseCents) * 100,
    dailyChangeBaseCents: prevClose === null ? null : value(priceScaled! - prevClose, fxRate),
    dailyChangePct: prevClose ? ((priceScaled! - prevClose) / prevClose) * 100 : null,
    allocationPct: null,
  };
}

export type PortfolioSummary = {
  totalValueCents: number;
  totalCostCents: number | null;
  totalPnlCents: number | null;
  totalPnlPct: number | null;
  totalDailyChangeCents: number | null;
  totalDailyChangePct: number | null;
  missingPriceCount: number;
  missingFxCount: number;
  lastFetchedAt: string | null;
  hasStaleOrErrors: boolean;
  /** Every held position is priced and converted, so the total is trustworthy. */
  complete: boolean;
};

export function summarizePortfolio(views: HoldingView[]): { holdings: HoldingView[]; summary: PortfolioSummary } {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const valued = views.filter((h) => h.marketValueBaseCents !== null);
  const totalValueCents = sum(valued.map((h) => h.marketValueBaseCents!));

  // P&L compares only positions that have both a value and a cost basis.
  const costed = views.filter((h) => h.unrealizedPnlBaseCents !== null);
  const totalCostCents = costed.length ? sum(costed.map((h) => h.costBasisBaseCents!)) : null;
  const totalPnlCents = costed.length ? sum(costed.map((h) => h.unrealizedPnlBaseCents!)) : null;

  const moved = views.filter((h) => h.dailyChangeBaseCents !== null);
  const daily = moved.length ? sum(moved.map((h) => h.dailyChangeBaseCents!)) : null;
  const previous = daily === null ? 0 : sum(moved.map((h) => h.marketValueBaseCents!)) - daily;

  const held = views.filter((h) => h.shares > 0);
  const missingPriceCount = held.filter((h) => h.priceScaled === null).length;
  const missingFxCount = held.filter((h) => h.missingFx).length;

  return {
    holdings: views.map((h) => ({
      ...h,
      allocationPct:
        h.marketValueBaseCents === null || totalValueCents === 0
          ? null
          : (h.marketValueBaseCents / totalValueCents) * 100,
    })),
    summary: {
      totalValueCents,
      totalCostCents,
      totalPnlCents,
      totalPnlPct: totalCostCents ? (totalPnlCents! / totalCostCents) * 100 : null,
      totalDailyChangeCents: daily,
      totalDailyChangePct: previous ? (daily! / previous) * 100 : null,
      missingPriceCount,
      missingFxCount,
      lastFetchedAt: views.map((h) => h.fetchedAt).filter((v): v is string => v !== null).sort().at(-1) ?? null,
      hasStaleOrErrors: views.some((h) => h.stale) || missingPriceCount > 0 || missingFxCount > 0,
      complete: held.length > 0 && missingPriceCount === 0 && missingFxCount === 0,
    },
  };
}
