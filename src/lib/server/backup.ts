import { z } from "zod";
import { getDb, type Db } from "@/db";
import {
  categories, fxRates, holdings, portfolioSnapshots, priceCache, recurringRules, settings, transactions,
} from "@/db/schema";
import { currencySchema, dateSchema, FLOW_TYPES, FREQUENCIES, RULE_STATUSES, symbolSchema, THEMES } from "@/lib/validators";
import { HttpError } from "./http";

const id = z.number().int().positive();
const positive = z.number().int().positive();
const whole = z.number().int();
const text = z.string();
const stamp = z.string();
const flag = z.boolean();

const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: stamp,
  settings: z
    .array(z.object({ id: z.literal(1), baseCurrency: currencySchema, priceTtlHours: positive, theme: z.enum(THEMES), updatedAt: stamp }))
    .length(1),
  categories: z.array(
    z.object({
      id, name: text.min(1), type: z.enum(FLOW_TYPES), color: text.regex(/^#[0-9a-fA-F]{6}$/), icon: text,
      isSubscription: flag, isArchived: flag, sortOrder: whole,
    }),
  ),
  recurringRules: z.array(
    z.object({
      id, type: z.enum(FLOW_TYPES), name: text.min(1), amountCents: positive, categoryId: id,
      frequency: z.enum(FREQUENCIES), anchorDay: whole.min(1).max(31), nextDueDate: dateSchema,
      status: z.enum(RULE_STATUSES), lastPostedDate: dateSchema.nullable(), notes: text.nullable(), createdAt: stamp,
    }),
  ),
  transactions: z.array(
    z.object({
      id, type: z.enum(FLOW_TYPES), title: text.min(1), amountCents: positive, date: dateSchema, categoryId: id,
      paymentMethod: text.nullable(), notes: text.nullable(), excludeFromSpending: flag,
      recurringRuleId: id.nullable(), createdAt: stamp, updatedAt: stamp,
    }),
  ),
  holdings: z.array(
    z.object({
      id, symbol: symbolSchema, displayName: text.nullable(), shares: z.number().min(0),
      avgCostScaled: positive.nullable(), currency: currencySchema, currencyLocked: flag,
      manualPriceScaled: positive.nullable(), notes: text.nullable(), createdAt: stamp, updatedAt: stamp,
    }),
  ),
  priceCache: z.array(
    z.object({
      symbol: symbolSchema, closePriceScaled: positive, prevCloseScaled: positive.nullable(), currency: currencySchema,
      priceDate: dateSchema, fetchedAt: stamp, provider: z.enum(["yahoo", "twelvedata"]), lastError: text.nullable(),
    }),
  ),
  fxRates: z.array(z.object({ pair: text.regex(/^[A-Z]{3}_[A-Z]{3}$/), rate: z.number().positive(), isManual: flag, fetchedAt: stamp })),
  portfolioSnapshots: z.array(
    z.object({ date: dateSchema, totalValueCents: whole, totalCostCents: whole.nullable(), baseCurrency: currencySchema }),
  ),
});

export type Backup = z.infer<typeof backupSchema>;

export function createBackup(db: Db = getDb()): Backup {
  // One read transaction, so the tables are consistent with each other.
  return db.transaction((tx) => ({
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    settings: tx.select().from(settings).all() as Backup["settings"],
    categories: tx.select().from(categories).all(),
    recurringRules: tx.select().from(recurringRules).all(),
    transactions: tx.select().from(transactions).all(),
    holdings: tx.select().from(holdings).all(),
    priceCache: tx.select().from(priceCache).all(),
    fxRates: tx.select().from(fxRates).all(),
    portfolioSnapshots: tx.select().from(portfolioSnapshots).all(),
  }));
}

/** Replaces everything, or nothing: any bad row rolls the whole restore back. */
export function restoreBackup(payload: unknown, db: Db = getDb()) {
  const data = backupSchema.parse(payload);
  const categoryType = new Map(data.categories.map((c) => [c.id, c.type]));
  for (const row of [...data.transactions, ...data.recurringRules]) {
    if (categoryType.get(row.categoryId) !== row.type) {
      throw new HttpError(400, "Backup is inconsistent: a record points at a missing or wrong category");
    }
  }
  try {
    db.transaction((tx) => {
      // Children first on delete, parents first on insert.
      for (const table of [transactions, recurringRules, categories, holdings, priceCache, fxRates, portfolioSnapshots, settings]) {
        tx.delete(table).run();
      }
      for (const row of data.settings) tx.insert(settings).values(row).run();
      for (const row of data.categories) tx.insert(categories).values(row).run();
      for (const row of data.recurringRules) tx.insert(recurringRules).values(row).run();
      for (const row of data.transactions) tx.insert(transactions).values(row).run();
      for (const row of data.holdings) tx.insert(holdings).values(row).run();
      for (const row of data.priceCache) tx.insert(priceCache).values(row).run();
      for (const row of data.fxRates) tx.insert(fxRates).values(row).run();
      for (const row of data.portfolioSnapshots) tx.insert(portfolioSnapshots).values(row).run();
    });
  } catch (error) {
    const code = (error as { cause?: { code?: string }; code?: string }).cause?.code ?? (error as { code?: string }).code;
    if (code?.startsWith("SQLITE_CONSTRAINT")) {
      throw new HttpError(400, "Backup is inconsistent (duplicate or dangling record). Nothing was changed.");
    }
    throw error;
  }
  return { transactions: data.transactions.length, holdings: data.holdings.length };
}
