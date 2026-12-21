import { and, asc, eq, max } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { categories, recurringRules, transactions, type Category } from "@/db/schema";
import { HttpError } from "./http";

export function listCategories(
  options: { includeArchived?: boolean; type?: "income" | "expense" } = {},
  db: Db = getDb(),
): Category[] {
  return db
    .select()
    .from(categories)
    .where(
      and(
        options.type ? eq(categories.type, options.type) : undefined,
        options.includeArchived ? undefined : eq(categories.isArchived, false),
      ),
    )
    .orderBy(asc(categories.type), asc(categories.sortOrder), asc(categories.name))
    .all();
}

export function getCategory(id: number, db: Db = getDb()): Category {
  const row = db.select().from(categories).where(eq(categories.id, id)).get();
  if (!row) throw new HttpError(404, "Category not found");
  return row;
}

/** A record may only point at a category of its own type. */
export function assertCategory(id: number, type: "income" | "expense", db: Db = getDb()): void {
  const row = db.select().from(categories).where(eq(categories.id, id)).get();
  if (!row) throw new HttpError(400, "Category does not exist");
  if (row.type !== type) throw new HttpError(400, `Choose an ${type} category`);
}

export function createCategory(
  input: Omit<typeof categories.$inferInsert, "id" | "sortOrder">,
  db: Db = getDb(),
): Category {
  const last = db
    .select({ value: max(categories.sortOrder) })
    .from(categories)
    .where(eq(categories.type, input.type))
    .get();
  return db
    .insert(categories)
    .values({ ...input, sortOrder: (last?.value ?? -1) + 1 })
    .returning()
    .get();
}

export function updateCategory(
  id: number,
  patch: Partial<typeof categories.$inferInsert>,
  db: Db = getDb(),
): Category {
  const current = getCategory(id, db);
  if (Object.keys(patch).length === 0) return current;
  return db.update(categories).set(patch).where(eq(categories.id, id)).returning().get();
}

export function deleteCategory(id: number, db: Db = getDb()): void {
  getCategory(id, db);
  const used =
    db.select({ id: transactions.id }).from(transactions).where(eq(transactions.categoryId, id)).limit(1).get() ??
    db.select({ id: recurringRules.id }).from(recurringRules).where(eq(recurringRules.categoryId, id)).limit(1).get();
  if (used) throw new HttpError(409, "This category is in use. Archive it instead.");
  db.delete(categories).where(eq(categories.id, id)).run();
}
