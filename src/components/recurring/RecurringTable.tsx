"use client";

import { Pencil, Trash2 } from "lucide-react";
import { CategoryChip } from "@/components/shared/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { RuleView } from "@/lib/api-types";
import { displayDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { FREQUENCY_LABELS } from "@/lib/recurring";
import { cn } from "@/lib/utils";

export function RecurringTable({
  rules,
  currency,
  onToggle,
  onEdit,
  onDelete,
}: {
  rules: RuleView[];
  currency: string;
  onToggle: (rule: RuleView) => void;
  onEdit: (rule: RuleView) => void;
  onDelete: (rule: RuleView) => void;
}) {
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Frequency</TableHead>
            <TableHead>Next due</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right">Per month</TableHead>
            <TableHead>Active</TableHead>
            <TableHead><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rules.map((rule) => (
            <TableRow key={rule.id} className={cn(rule.status === "paused" && "text-muted-foreground")}>
              <TableCell className="font-medium">{rule.name}</TableCell>
              <TableCell><CategoryChip name={rule.categoryName} color={rule.categoryColor} icon={rule.categoryIcon} /></TableCell>
              <TableCell>{FREQUENCY_LABELS[rule.frequency]}</TableCell>
              <TableCell className="whitespace-nowrap">{displayDate(rule.nextDueDate)}</TableCell>
              <TableCell className={cn("text-right tabular-nums", rule.type === "income" && "text-positive")}>
                {rule.type === "income" ? "+" : ""}{formatMoney(rule.amountCents, currency)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(rule.monthlyEquivalentCents, currency)}</TableCell>
              <TableCell>
                <Switch checked={rule.status === "active"} aria-label={`${rule.name} active`} onCheckedChange={() => onToggle(rule)} />
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${rule.name}`} onClick={() => onEdit(rule)}><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${rule.name}`} onClick={() => onDelete(rule)}><Trash2 /></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
