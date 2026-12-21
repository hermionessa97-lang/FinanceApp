import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { categories, transactions } from "@/db/schema";
import type { DashboardData } from "@/lib/api-types";
import { lastMonths, monthLabel, monthRange, todayLocal, addDays } from "@/lib/dates";
import { loadPortfolio } from "@/lib/market-data/service";
import { listRules } from "./recurring";
import { getSettings } from "./settings";
import { listTransactions } from "./transactions";

const counted = sql`case when ${transactions.type} = 'expense' and ${transactions.excludeFromSpending} = 1 then 0 else ${transactions.amountCents} end`;

export function dashboard(month: string, db: Db = getDb()): DashboardData {
  const months = lastMonths(month, 6);
  const monthExpr = sql<string>`substr(${transactions.date}, 1, 7)`;
  const totals = db
    .select({ month: monthExpr, type: transactions.type, cents: sql<number>`sum(${counted})` })
    .from(transactions)
    .where(and(gte(transactions.date, monthRange(months[0]).from), lte(transactions.date, monthRange(month).to)))
    .groupBy(monthExpr, transactions.type)
    .all();
  const total = (m: string, type: "income" | "expense") =>
    totals.find((t) => t.month === m && t.type === type)?.cents ?? 0;

  const { from, to } = monthRange(month);
  const inMonth = and(gte(transactions.date, from), lte(transactions.date, to), eq(transactions.type, "expense"));
  const amount = sql<number>`sum(${transactions.amountCents})`;
  const categoryBreakdown = db
    .select({ categoryId: categories.id, name: categories.name, color: categories.color, amountCents: amount })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(inMonth, eq(transactions.excludeFromSpending, false)))
    .groupBy(categories.id)
    .orderBy(desc(amount))
    .all();
  const excludedCount = db
    .select({ n: sql<number>`count(*)` })
    .from(transactions)
    .where(and(inMonth, eq(transactions.excludeFromSpending, true)))
    .get()!.n;

  const income = total(month, "income");
  const expenses = total(month, "expense");
  const horizon = addDays(todayLocal(), 30);
  const portfolio = loadPortfolio(db);

  return {
    month,
    baseCurrency: getSettings(db).baseCurrency,
    totalIncomeCents: income,
    totalExpensesCents: expenses,
    netCashFlowCents: income - expenses,
    savingsRatePct: income > 0 ? ((income - expenses) / income) * 100 : null,
    excludedCount,
    monthlyCashFlowSeries: months.map((m) => ({
      month: m,
      label: monthLabel(m, "short"),
      incomeCents: total(m, "income"),
      expenseCents: total(m, "expense"),
    })),
    categoryBreakdown,
    upcomingBills: listRules(db).filter(
      (r) => r.status === "active" && r.type === "expense" && r.nextDueDate <= horizon,
    ),
    recentTransactions: listTransactions({ sort: "date_desc", page: 1, pageSize: 6 }, db).items,
    portfolioSummary: {
      holdingsCount: portfolio.holdings.length,
      totalValueCents: portfolio.summary.totalValueCents,
      totalDailyChangeCents: portfolio.summary.totalDailyChangeCents,
      totalDailyChangePct: portfolio.summary.totalDailyChangePct,
      totalPnlCents: portfolio.summary.totalPnlCents,
      totalPnlPct: portfolio.summary.totalPnlPct,
      topHoldings: [...portfolio.holdings]
        .sort((a, b) => (b.marketValueBaseCents ?? -1) - (a.marketValueBaseCents ?? -1))
        .slice(0, 5),
      lastFetchedAt: portfolio.summary.lastFetchedAt,
      hasStaleOrErrors: portfolio.summary.hasStaleOrErrors,
    },
  };
}
