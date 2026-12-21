import { sql } from "drizzle-orm";
import { check, index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const flowType = () => text("type", { enum: ["income", "expense"] }).notNull();
const bool = (name: string) => integer(name, { mode: "boolean" }).notNull().default(false);

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey().default(1),
  baseCurrency: text("base_currency").notNull().default("USD"),
  priceTtlHours: integer("price_ttl_hours").notNull().default(12),
  theme: text("theme", { enum: ["light", "dark", "system"] }).notNull().default("system"),
  updatedAt: text("updated_at").notNull(),
});

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    type: flowType(),
    color: text("color").notNull(),
    icon: text("icon").notNull().default("tag"),
    isSubscription: bool("is_subscription"),
    isArchived: bool("is_archived"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("categories_name_type_uq").on(t.name, t.type)],
);

export const recurringRules = sqliteTable(
  "recurring_rules",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: flowType(),
    name: text("name").notNull(),
    amountCents: integer("amount_cents").notNull(),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    frequency: text("frequency", {
      enum: ["weekly", "biweekly", "monthly", "quarterly", "yearly"],
    }).notNull(),
    anchorDay: integer("anchor_day").notNull(),
    nextDueDate: text("next_due_date").notNull(),
    status: text("status", { enum: ["active", "paused"] }).notNull().default("active"),
    lastPostedDate: text("last_posted_date"),
    notes: text("notes"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [
    check("recurring_amount_positive", sql`${t.amountCents} > 0`),
    check("recurring_anchor_day", sql`${t.anchorDay} between 1 and 31`),
  ],
);

export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: flowType(),
    title: text("title").notNull(),
    amountCents: integer("amount_cents").notNull(),
    date: text("date").notNull(),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    paymentMethod: text("payment_method"),
    notes: text("notes"),
    excludeFromSpending: bool("exclude_from_spending"),
    recurringRuleId: integer("recurring_rule_id").references(() => recurringRules.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    index("transactions_date_idx").on(t.date),
    index("transactions_type_idx").on(t.type),
    index("transactions_category_idx").on(t.categoryId),
    check("transactions_amount_positive", sql`${t.amountCents} > 0`),
  ],
);

export const holdings = sqliteTable("holdings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  symbol: text("symbol").notNull().unique(),
  displayName: text("display_name"),
  shares: real("shares").notNull(),
  avgCostScaled: integer("avg_cost_scaled"),
  currency: text("currency").notNull().default("USD"),
  currencyLocked: bool("currency_locked"),
  manualPriceScaled: integer("manual_price_scaled"),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const priceCache = sqliteTable("price_cache", {
  symbol: text("symbol").primaryKey(),
  closePriceScaled: integer("close_price_scaled").notNull(),
  prevCloseScaled: integer("prev_close_scaled"),
  currency: text("currency").notNull(),
  priceDate: text("price_date").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  provider: text("provider", { enum: ["yahoo", "twelvedata"] }).notNull(),
  lastError: text("last_error"),
});

export const fxRates = sqliteTable("fx_rates", {
  pair: text("pair").primaryKey(),
  rate: real("rate").notNull(),
  isManual: bool("is_manual"),
  fetchedAt: text("fetched_at").notNull(),
});

export const portfolioSnapshots = sqliteTable("portfolio_snapshots", {
  date: text("date").primaryKey(),
  totalValueCents: integer("total_value_cents").notNull(),
  totalCostCents: integer("total_cost_cents"),
  baseCurrency: text("base_currency").notNull(),
});

export type Settings = typeof settings.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type RecurringRule = typeof recurringRules.$inferSelect;
export type Holding = typeof holdings.$inferSelect;
export type PriceCacheEntry = typeof priceCache.$inferSelect;
export type FxRate = typeof fxRates.$inferSelect;
export type PortfolioSnapshot = typeof portfolioSnapshots.$inferSelect;
