import { and, asc, count, desc, eq, getTableColumns, gte, lte, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { getDb, type Db } from "@/db";
import { categories, transactions } from "@/db/schema";
import type { TransactionPage, TransactionView } from "@/lib/api-types";
import { parseAmountToCents } from "@/lib/money";
import type {
  TransactionFilters,
  transactionCreateSchema,
  transactionUpdateSchema,
} from "@/lib/validators";
import { assertCategory } from "./categories";
import { HttpError } from "./http";

const columns = {
  ...getTableColumns(transactions),
  categoryName: categories.name,
  categoryColor: categories.color,
  categoryIcon: categories.icon,
};

function buildWhere(filters: TransactionFilters): SQL | undefined {
  const like = filters.q ? `%${filters.q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  return and(
    like
      ? sql`(${transactions.title} like ${like} escape '\\' or coalesce(${transactions.notes}, '') like ${like} escape '\\')`
      : undefined,
    filters.type ? eq(transactions.type, filters.type) : undefined,
    filters.categoryId ? eq(transactions.categoryId, filters.categoryId) : undefined,
    filters.paymentMethod ? eq(transactions.paymentMethod, filters.paymentMethod) : undefined,
    filters.from ? gte(transactions.date, filters.from) : undefined,
    filters.to ? lte(transactions.date, filters.to) : undefined,
  );
}

const ORDER = {
  date_desc: [desc(transactions.date), desc(transactions.id)],
  date_asc: [asc(transactions.date), asc(transactions.id)],
  amount_desc: [desc(transactions.amountCents), desc(transactions.id)],
  amount_asc: [asc(transactions.amountCents), asc(transactions.id)],
};

function select(db: Db, filters: TransactionFilters) {
  return db
    .select(columns)
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(buildWhere(filters))
    .orderBy(...ORDER[filters.sort]);
}

export function allTransactions(filters: TransactionFilters, db: Db = getDb()): TransactionView[] {
  return select(db, filters).all();
}

export function listTransactions(filters: TransactionFilters, db: Db = getDb()): TransactionPage {
  const items = select(db, filters)
    .limit(filters.pageSize)
    .offset((filters.page - 1) * filters.pageSize)
    .all();
  const totals = db
    .select({
      total: count(),
      income: sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amountCents} end), 0)`,
      expense: sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' and ${transactions.excludeFromSpending} = 0 then ${transactions.amountCents} end), 0)`,
      excluded: sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' and ${transactions.excludeFromSpending} = 1 then 1 end), 0)`,
    })
    .from(transactions)
    .where(buildWhere(filters))
    .get()!;
  return {
    items,
    total: totals.total,
    page: filters.page,
    pageSize: filters.pageSize,
    summary: {
      incomeCents: totals.income,
      expenseCents: totals.expense,
      netCents: totals.income - totals.expense,
      excludedCount: totals.excluded,
    },
  };
}

export function getTransaction(id: number, db: Db = getDb()): TransactionView {
  const row = db
    .select(columns)
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(transactions.id, id))
    .get();
  if (!row) throw new HttpError(404, "Transaction not found");
  return row;
}

export function createTransaction(
  input: z.output<typeof transactionCreateSchema>,
  db: Db = getDb(),
): TransactionView {
  assertCategory(input.categoryId, input.type, db);
  const now = new Date().toISOString();
  const { amount, ...rest } = input;
  const { id } = db
    .insert(transactions)
    .values({ ...rest, amountCents: parseAmountToCents(amount), createdAt: now, updatedAt: now })
    .returning({ id: transactions.id })
    .get();
  return getTransaction(id, db);
}

export function updateTransaction(
  id: number,
  patch: z.output<typeof transactionUpdateSchema>,
  db: Db = getDb(),
): TransactionView {
  const current = getTransaction(id, db);
  assertCategory(patch.categoryId ?? current.categoryId, patch.type ?? current.type, db);
  const { amount, ...rest } = patch;
  db.update(transactions)
    .set({
      ...rest,
      amountCents: amount === undefined ? undefined : parseAmountToCents(amount),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(transactions.id, id))
    .run();
  return getTransaction(id, db);
}

export function deleteTransaction(id: number, db: Db = getDb()): void {
  const result = db.delete(transactions).where(eq(transactions.id, id)).run();
  if (result.changes === 0) throw new HttpError(404, "Transaction not found");
}
