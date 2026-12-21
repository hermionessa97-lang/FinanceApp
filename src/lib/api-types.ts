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
