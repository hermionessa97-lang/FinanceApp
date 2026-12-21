"use client";

import { Button } from "@/components/ui/button";
import type { RuleView } from "@/lib/api-types";
import { displayDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { DueBadge } from "./DueBadge";
import { skipCycle } from "./PostDialog";

const URGENT = new Set(["overdue", "due_today", "due_soon"]);

export function RecurringDueBanner({ rules, currency, onPost }: { rules: RuleView[]; currency: string; onPost: (rule: RuleView) => void }) {
  const due = rules.filter((r) => r.status === "active" && URGENT.has(r.dueStatus));
  if (due.length === 0) return null;
  return (
    <section aria-label="Due now and soon" className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
      <h2 className="mb-2 font-medium">Needs attention ({due.length})</h2>
      <ul className="divide-y divide-amber-500/20">
        {due.map((rule) => (
          <li key={rule.id} className="flex flex-wrap items-center gap-3 py-2">
            <DueBadge status={rule.dueStatus} />
            <span className="min-w-32 flex-1 text-sm">
              <span className="font-medium">{rule.name}</span>{" "}
              <span className="text-muted-foreground">{displayDate(rule.nextDueDate)}</span>
            </span>
            <span className="text-sm tabular-nums">{formatMoney(rule.amountCents, currency)}</span>
            <Button size="sm" onClick={() => onPost(rule)}>Post</Button>
            <Button size="sm" variant="outline" onClick={() => skipCycle(rule)}>Skip</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
