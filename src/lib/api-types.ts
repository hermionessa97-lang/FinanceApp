// Response shapes shared by the API and the pages. Types only, safe for the browser.

import type { RecurringRule, Transaction } from "@/db/schema";

export type { Category, Holding, RecurringRule, Settings } from "@/db/schema";

export type TransactionView = Transaction & {
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
};

export type TransactionPage = {
  items: TransactionView[];
  total: number;
  page: number;
  pageSize: number;
  summary: { incomeCents: number; expenseCents: number; netCents: number; excludedCount: number };
};

export type RuleView = RecurringRule & {
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  isSubscription: boolean;
  dueStatus: import("./recurring").DueStatus;
  monthlyEquivalentCents: number;
};

export type RecurringList = {
  rules: RuleView[];
  summary: ReturnType<typeof import("./recurring").summarizeRules>;
};

export type DashboardData = {
  month: string;
  baseCurrency: string;
  totalIncomeCents: number;
  totalExpensesCents: number;
  netCashFlowCents: number;
  savingsRatePct: number | null;
  excludedCount: number;
  monthlyCashFlowSeries: { month: string; label: string; incomeCents: number; expenseCents: number }[];
  categoryBreakdown: { categoryId: number; name: string; color: string; amountCents: number }[];
  upcomingBills: RuleView[];
  recentTransactions: TransactionView[];
  portfolioSummary: {
    holdingsCount: number;
    totalValueCents: number;
    totalDailyChangeCents: number | null;
    totalDailyChangePct: number | null;
    totalPnlCents: number | null;
    totalPnlPct: number | null;
    topHoldings: import("./portfolio").HoldingView[];
    lastFetchedAt: string | null;
    hasStaleOrErrors: boolean;
  };
};

export type SettingsData = {
  settings: import("@/db/schema").Settings;
  provider: { name: "yahoo" | "twelvedata"; apiKeyRequired: boolean; apiKeyConfigured: boolean };
  fxRates: import("@/db/schema").FxRate[];
};
