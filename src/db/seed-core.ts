import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./default-categories";
import type { Db } from "./index";
import { categories, settings } from "./schema";

/** Idempotent: existing rows are left as the user edited them. */
export function seedDefaults(db: Db): void {
  const ttl = Number(process.env.PRICE_CACHE_TTL_HOURS);
  db.transaction((tx) => {
    tx.insert(settings)
      .values({
        id: 1,
        priceTtlHours: Number.isInteger(ttl) && ttl > 0 ? ttl : 12,
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoNothing()
      .run();

    // Defaults go in only once, so a renamed default does not come back on the next run.
    if (tx.select({ id: categories.id }).from(categories).limit(1).get()) return;

    const rows = [
      ...EXPENSE_CATEGORIES.map((c, i) => ({ ...c, type: "expense" as const, sortOrder: i })),
      ...INCOME_CATEGORIES.map((c, i) => ({ ...c, type: "income" as const, sortOrder: i })),
    ];
    tx.insert(categories).values(rows).onConflictDoNothing().run();
  });
}
