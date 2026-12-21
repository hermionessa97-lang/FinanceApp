import { asc, eq, getTableColumns } from "drizzle-orm";
import type { z } from "zod";
import { getDb, type Db } from "@/db";
import { categories, recurringRules, transactions, type RecurringRule } from "@/db/schema";
import type { RecurringList, RuleView } from "@/lib/api-types";
import { parts, todayLocal } from "@/lib/dates";
import { parseAmountToCents } from "@/lib/money";
import { advanceDueDate, dueStatus, summarizeRules, toMonthlyEquivalentCents } from "@/lib/recurring";
import type { recurringCreateSchema, recurringPostSchema, recurringUpdateSchema } from "@/lib/validators";
import { assertCategory } from "./categories";
import { HttpError } from "./http";

export function listRules(db: Db = getDb(), today = todayLocal()): RuleView[] {
  return db
    .select({
      ...getTableColumns(recurringRules),
      categoryName: categories.name,
      categoryColor: categories.color,
      categoryIcon: categories.icon,
      isSubscription: categories.isSubscription,
    })
    .from(recurringRules)
    .innerJoin(categories, eq(recurringRules.categoryId, categories.id))
    .orderBy(asc(recurringRules.nextDueDate), asc(recurringRules.id))
    .all()
    .map((rule) => ({
      ...rule,
      dueStatus: dueStatus(rule.nextDueDate, today),
      monthlyEquivalentCents: toMonthlyEquivalentCents(rule.amountCents, rule.frequency),
    }));
}

export function recurringOverview(db: Db = getDb()): RecurringList {
  const rules = listRules(db);
  return { rules, summary: summarizeRules(rules) };
}

function getRule(id: number, db: Db): RecurringRule {
  const rule = db.select().from(recurringRules).where(eq(recurringRules.id, id)).get();
  if (!rule) throw new HttpError(404, "Recurring rule not found");
  return rule;
}

export function createRule(input: z.output<typeof recurringCreateSchema>, db: Db = getDb()): RecurringRule {
  assertCategory(input.categoryId, input.type, db);
  const { amount, ...rest } = input;
  return db
    .insert(recurringRules)
    .values({
      ...rest,
      amountCents: parseAmountToCents(amount),
      anchorDay: parts(input.nextDueDate).day,
      createdAt: new Date().toISOString(),
    })
    .returning()
    .get();
}

export function updateRule(
  id: number,
  patch: z.output<typeof recurringUpdateSchema>,
  db: Db = getDb(),
): RecurringRule {
  const current = getRule(id, db);
  assertCategory(patch.categoryId ?? current.categoryId, patch.type ?? current.type, db);
  const { amount, ...rest } = patch;
  // Re-saving an unchanged date (e.g. Feb 28 for a "31st" bill) must keep the anchor.
  const movedDate = patch.nextDueDate !== undefined && patch.nextDueDate !== current.nextDueDate;
  const changes = {
    ...rest,
    amountCents: amount === undefined ? undefined : parseAmountToCents(amount),
    anchorDay: movedDate ? parts(patch.nextDueDate!).day : undefined,
  };
  if (Object.values(changes).every((v) => v === undefined)) return current;
  return db.update(recurringRules).set(changes).where(eq(recurringRules.id, id)).returning().get();
}

export function deleteRule(id: number, db: Db = getDb()): void {
  const result = db.delete(recurringRules).where(eq(recurringRules.id, id)).run();
  if (result.changes === 0) throw new HttpError(404, "Recurring rule not found");
}

/** A second click, or a stale tab, must not post the same cycle twice. */
function assertCycle(rule: RecurringRule, expectedDueDate: string | undefined) {
  if (rule.status !== "active") throw new HttpError(409, "This rule is paused. Resume it first.");
  if (expectedDueDate && expectedDueDate !== rule.nextDueDate) {
    throw new HttpError(409, `Already handled. The next due date is now ${rule.nextDueDate}.`);
  }
}

export function postRule(id: number, input: z.output<typeof recurringPostSchema>, db: Db = getDb()) {
  // "immediate" takes the write lock before reading, so two posts cannot interleave.
  return db.transaction(
    (tx) => {
      const rule = getRule(id, tx as unknown as Db);
      assertCycle(rule, input.expectedDueDate);
      const today = todayLocal();
      const date = input.date ?? (rule.nextDueDate < today ? rule.nextDueDate : today);
      const now = new Date().toISOString();
      const transaction = tx
        .insert(transactions)
        .values({
          type: rule.type,
          title: rule.name,
          amountCents: input.amount === undefined ? rule.amountCents : parseAmountToCents(input.amount),
          date,
          categoryId: rule.categoryId,
          notes: input.notes ?? rule.notes,
          recurringRuleId: rule.id,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
        .get();
      const updated = tx
        .update(recurringRules)
        .set({
          lastPostedDate: date,
          nextDueDate: advanceDueDate(rule.nextDueDate, rule.frequency, rule.anchorDay),
        })
        .where(eq(recurringRules.id, id))
        .returning()
        .get();
      return { transaction, rule: updated };
    },
    { behavior: "immediate" },
  );
}

export function skipRule(id: number, expectedDueDate?: string, db: Db = getDb()): RecurringRule {
  return db.transaction(
    (tx) => {
      const rule = getRule(id, tx as unknown as Db);
      assertCycle(rule, expectedDueDate);
      return tx
        .update(recurringRules)
        .set({ nextDueDate: advanceDueDate(rule.nextDueDate, rule.frequency, rule.anchorDay) })
        .where(eq(recurringRules.id, id))
        .returning()
        .get();
    },
    { behavior: "immediate" },
  );
}
