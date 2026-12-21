import { addDays, addMonthsClamped } from "./dates";
import { roundHalfAway } from "./money";
import type { FREQUENCIES } from "./validators";

export type Frequency = (typeof FREQUENCIES)[number];
export type DueStatus = "overdue" | "due_today" | "due_soon" | "upcoming" | "later";

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const PER_YEAR: Record<Frequency, number> = { weekly: 52, biweekly: 26, monthly: 12, quarterly: 4, yearly: 1 };

export function advanceDueDate(dateStr: string, frequency: Frequency, anchorDay: number): string {
  switch (frequency) {
    case "weekly":
      return addDays(dateStr, 7);
    case "biweekly":
      return addDays(dateStr, 14);
    case "monthly":
      return addMonthsClamped(dateStr, 1, anchorDay);
    case "quarterly":
      return addMonthsClamped(dateStr, 3, anchorDay);
    case "yearly":
      return addMonthsClamped(dateStr, 12, anchorDay);
  }
}

export function toAnnualCents(amountCents: number, frequency: Frequency): number {
  return amountCents * PER_YEAR[frequency];
}

export function toMonthlyEquivalentCents(amountCents: number, frequency: Frequency): number {
  return roundHalfAway(toAnnualCents(amountCents, frequency) / 12);
}

export function dueStatus(nextDueDate: string, today: string): DueStatus {
  if (nextDueDate < today) return "overdue";
  if (nextDueDate === today) return "due_today";
  if (nextDueDate <= addDays(today, 7)) return "due_soon";
  if (nextDueDate <= addDays(today, 30)) return "upcoming";
  return "later";
}

export type SummaryInput = {
  type: "income" | "expense";
  amountCents: number;
  frequency: Frequency;
  status: "active" | "paused";
  isSubscription: boolean;
};

/** Paused rules are not counted. Annual totals use the exact factor, not 12 rounded months. */
export function summarizeRules(rules: SummaryInput[]) {
  const active = rules.filter((r) => r.status === "active");
  const expenses = active.filter((r) => r.type === "expense");
  const sum = (list: SummaryInput[], fn: (amount: number, f: Frequency) => number) =>
    list.reduce((total, r) => total + fn(r.amountCents, r.frequency), 0);
  return {
    totalMonthlyExpensesCents: sum(expenses, toMonthlyEquivalentCents),
    totalAnnualExpensesCents: sum(expenses, toAnnualCents),
    totalMonthlySubscriptionsCents: sum(expenses.filter((r) => r.isSubscription), toMonthlyEquivalentCents),
    totalMonthlyIncomeCents: sum(active.filter((r) => r.type === "income"), toMonthlyEquivalentCents),
  };
}
