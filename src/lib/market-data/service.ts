import { asc, eq } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { fxRates, holdings, portfolioSnapshots, priceCache } from "@/db/schema";
import { todayLocal } from "@/lib/dates";
import { numberToPriceScaled } from "@/lib/money";
import { isStale, summarizePortfolio, toFxTable, valueHolding } from "@/lib/portfolio";
import { getSettings } from "@/lib/server/settings";
import { getProvider } from "./index";
import { REQUEST_TIMEOUT_MS, type MarketDataProvider } from "./types";

export type RefreshResult = {
  updated: number;
  skipped: number;
  failed: { symbol: string; error: string }[];
};

type Options = {
  force?: boolean;
  /** Limit quote requests to these symbols. */
  symbols?: string[];
  db?: Db;
  provider?: MarketDataProvider;
  timeoutMs?: number;
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The price provider timed out")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function mapLimit<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await task(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 300);

/** Current valuation from what is stored; never calls the provider. */
export function loadPortfolio(db: Db = getDb(), now = new Date()) {
  const settings = getSettings(db);
  const cache = new Map(db.select().from(priceCache).all().map((c) => [c.symbol, c]));
  const rates = db.select().from(fxRates).all();
  const fx = toFxTable(rates);
  const views = db
    .select()
    .from(holdings)
    .orderBy(asc(holdings.symbol))
    .all()
    .map((h) => valueHolding(h, cache.get(h.symbol), fx, settings.baseCurrency, settings.priceTtlHours, now));
  const history = db
    .select()
    .from(portfolioSnapshots)
    .where(eq(portfolioSnapshots.baseCurrency, settings.baseCurrency))
    .orderBy(asc(portfolioSnapshots.date))
    .all();

  const staleQuote = views.some((h) => isStale(h.fetchedAt, settings.priceTtlHours, now));
  const staleFx = neededPairs(views, settings.baseCurrency).some((pair) => {
    const row = rates.find((r) => r.pair === pair);
    return !row || (!row.isManual && isStale(row.fetchedAt, settings.priceTtlHours, now));
  });

  return {
    baseCurrency: settings.baseCurrency,
    ...summarizePortfolio(views),
    history,
    needsRefresh: views.length > 0 && (staleQuote || staleFx),
  };
}

export type PortfolioData = ReturnType<typeof loadPortfolio>;

function neededPairs(views: { currency: string; priceCurrency: string }[], base: string): string[] {
  const currencies = new Set(views.flatMap((h) => [h.currency, h.priceCurrency]));
  currencies.delete(base);
  return [...currencies].map((c) => `${c}_${base}`);
}

export async function refreshPortfolioPrices(options: Options = {}): Promise<RefreshResult> {
  const { force = false, db = getDb(), timeoutMs = REQUEST_TIMEOUT_MS } = options;
  const provider = options.provider ?? getProvider();
  const settings = getSettings(db);
  const result: RefreshResult = { updated: 0, skipped: 0, failed: [] };

  const targets = db
    .select()
    .from(holdings)
    .all()
    .filter((h) => !options.symbols || options.symbols.includes(h.symbol));
  const cached = new Map(db.select().from(priceCache).all().map((c) => [c.symbol, c]));
  const due = targets.filter((h) => force || isStale(cached.get(h.symbol)?.fetchedAt, settings.priceTtlHours));
  result.skipped = targets.length - due.length;

  await mapLimit(due, 3, async (holding) => {
    try {
      const quote = await withTimeout(provider.getQuote(holding.symbol), timeoutMs);
      const close = numberToPriceScaled(quote.closePrice);
      if (!Number.isSafeInteger(close) || close <= 0) throw new Error("The provider returned an invalid price");
      const row = {
        closePriceScaled: close,
        prevCloseScaled: quote.previousClose ? numberToPriceScaled(quote.previousClose) : null,
        currency: quote.currency,
        priceDate: quote.priceDate,
        fetchedAt: new Date().toISOString(),
        provider: quote.provider,
        lastError: null,
      };
      db.insert(priceCache)
        .values({ symbol: holding.symbol, ...row })
        .onConflictDoUpdate({ target: priceCache.symbol, set: row })
        .run();

      // Re-read: the holding may have been edited or deleted while we waited.
      const current = db.select().from(holdings).where(eq(holdings.id, holding.id)).get();
      if (current) {
        const patch = {
          displayName: current.displayName || !quote.displayName ? undefined : quote.displayName,
          currency: current.currencyLocked || current.currency === quote.currency ? undefined : quote.currency,
        };
        if (patch.displayName || patch.currency) {
          db.update(holdings).set(patch).where(eq(holdings.id, current.id)).run();
        }
      }
      result.updated++;
    } catch (error) {
      // Keep the last good price; only record what went wrong.
      db.update(priceCache)
        .set({ lastError: message(error) })
        .where(eq(priceCache.symbol, holding.symbol))
        .run();
      result.failed.push({ symbol: holding.symbol, error: message(error) });
    }
  });

  const base = settings.baseCurrency;
  const rates = new Map(db.select().from(fxRates).all().map((r) => [r.pair, r]));
  const pairs = neededPairs(loadPortfolio(db).holdings, base).filter((pair) => {
    const row = rates.get(pair);
    return !row || (!row.isManual && (force || isStale(row.fetchedAt, settings.priceTtlHours)));
  });

  await mapLimit(pairs, 3, async (pair) => {
    const from = pair.slice(0, 3);
    try {
      const rate = await withTimeout(provider.getFxRate(from, base), timeoutMs);
      if (!(rate > 0)) throw new Error("The provider returned an invalid rate");
      const row = { rate, isManual: false, fetchedAt: new Date().toISOString() };
      db.insert(fxRates).values({ pair, ...row }).onConflictDoUpdate({ target: fxRates.pair, set: row }).run();
    } catch (error) {
      result.failed.push({ symbol: `${from}/${base}`, error: message(error) });
    }
  });

  saveSnapshot(db);
  return result;
}

/** Skipped when any position is unpriced, so history never shows a false dip. */
export function saveSnapshot(db: Db = getDb()): void {
  const { summary, baseCurrency } = loadPortfolio(db);
  if (!summary.complete) return;
  const row = { totalValueCents: summary.totalValueCents, totalCostCents: summary.totalCostCents, baseCurrency };
  db.insert(portfolioSnapshots)
    .values({ date: todayLocal(), ...row })
    .onConflictDoUpdate({ target: portfolioSnapshots.date, set: row })
    .run();
}
