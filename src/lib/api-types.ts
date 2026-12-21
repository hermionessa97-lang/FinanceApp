// Response shapes shared by the API and the pages. Types only, safe for the browser.
import type { Transaction } from "@/db/schema";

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
