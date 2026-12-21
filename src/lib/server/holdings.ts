import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb, type Db } from "@/db";
import { holdings, priceCache, type Holding } from "@/db/schema";
import { refreshPortfolioPrices, saveSnapshot } from "@/lib/market-data/service";
import { numberToPriceScaled } from "@/lib/money";
import type { holdingCreateSchema, holdingUpdateSchema } from "@/lib/validators";
import { HttpError } from "./http";

const scaled = (value: number | null | undefined) =>
  value === undefined ? undefined : value === null ? null : numberToPriceScaled(value);

export function listHoldings(db: Db = getDb()): Holding[] {
  return db.select().from(holdings).orderBy(asc(holdings.symbol)).all();
}

function getHolding(id: number, db: Db): Holding {
  const row = db.select().from(holdings).where(eq(holdings.id, id)).get();
  if (!row) throw new HttpError(404, "Holding not found");
  return row;
}

export async function createHolding(input: z.output<typeof holdingCreateSchema>, db: Db = getDb()) {
  if (db.select().from(holdings).where(eq(holdings.symbol, input.symbol)).get()) {
    throw new HttpError(409, `${input.symbol} is already in your portfolio. Edit it instead.`);
  }
  const now = new Date().toISOString();
  const { avgCost, manualPrice, currency, ...rest } = input;
  const { id } = db
    .insert(holdings)
    .values({
      ...rest,
      avgCostScaled: scaled(avgCost),
      manualPriceScaled: scaled(manualPrice),
      currency: currency ?? "USD",
      currencyLocked: Boolean(currency),
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: holdings.id })
    .get();

  // Best effort: the holding is saved even if no price can be fetched.
  const refresh = await refreshPortfolioPrices({ symbols: [input.symbol], db }).catch(() => null);
  return {
    holding: getHolding(id, db),
    fetchError: refresh?.failed.find((f) => f.symbol === input.symbol)?.error,
  };
}

export function updateHolding(id: number, patch: z.output<typeof holdingUpdateSchema>, db: Db = getDb()): Holding {
  const current = getHolding(id, db);
  const { avgCost, manualPrice, currency, ...rest } = patch;
  let currencyPatch = {};
  if (currency === null) {
    const quote = db.select().from(priceCache).where(eq(priceCache.symbol, current.symbol)).get();
    currencyPatch = { currencyLocked: false, currency: quote?.currency ?? current.currency };
  } else if (currency !== undefined) {
    currencyPatch = { currencyLocked: true, currency };
  }
  db.update(holdings)
    .set({
      ...rest,
      ...currencyPatch,
      avgCostScaled: scaled(avgCost),
      manualPriceScaled: scaled(manualPrice),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(holdings.id, id))
    .run();
  saveSnapshot(db);
  return getHolding(id, db);
}

export function deleteHolding(id: number, db: Db = getDb()): void {
  const result = db.delete(holdings).where(eq(holdings.id, id)).run();
  if (result.changes === 0) throw new HttpError(404, "Holding not found");
  saveSnapshot(db);
}
