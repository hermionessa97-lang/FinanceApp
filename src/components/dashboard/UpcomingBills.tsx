"use client";

import Link from "next/link";
import { DueBadge } from "@/components/recurring/DueBadge";
import { Button } from "@/components/ui/button";
import type { RuleView } from "@/lib/api-types";
import { displayDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function UpcomingBills({ rules, currency, onPost }: { rules: RuleView[]; currency: string; onPost: (rule: RuleView) => void }) {
  if (rules.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing due in the next 30 days. <Link href="/recurring" className="underline">Manage recurring items</Link>
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {rules.map((rule) => (
        <li key={rule.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
          <span className="min-w-28 flex-1">
            <span className="block font-medium">{rule.name}</span>
            <span className="text-xs text-muted-foreground">{displayDate(rule.nextDueDate)}</span>
          </span>
          <DueBadge status={rule.dueStatus} />
          <span className="tabular-nums">{formatMoney(rule.amountCents, currency)}</span>
          <Button size="sm" variant="outline" onClick={() => onPost(rule)}>Post</Button>
        </li>
      ))}
    </ul>
  );
}
