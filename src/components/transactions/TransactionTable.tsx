"use client";

import { Copy, EyeOff, Pencil, Repeat, Trash2 } from "lucide-react";
import { CategoryChip } from "@/components/shared/CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TransactionView } from "@/lib/api-types";
import { displayDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function Amount({ tx, currency }: { tx: TransactionView; currency: string }) {
  const income = tx.type === "income";
  return (
    <span className={income ? "font-medium text-positive tabular-nums" : "tabular-nums"}>
      {income ? "+" : "-"}
      {formatMoney(tx.amountCents, currency)}
    </span>
  );
}

export function TransactionTable({
  items,
  currency,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  items: TransactionView[];
  currency: string;
  onEdit: (tx: TransactionView) => void;
  onDuplicate: (tx: TransactionView) => void;
  onDelete: (tx: TransactionView) => void;
}) {
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Title / payee</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Method</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((tx) => (
            <TableRow key={tx.id}>
              <TableCell className="whitespace-nowrap text-muted-foreground">{displayDate(tx.date)}</TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium">{tx.title}</span>
                  {tx.recurringRuleId && (
                    <Badge variant="secondary"><Repeat aria-hidden /> Recurring</Badge>
                  )}
                  {tx.excludeFromSpending && (
                    <Badge variant="outline"><EyeOff aria-hidden /> Excluded</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <CategoryChip name={tx.categoryName} color={tx.categoryColor} icon={tx.categoryIcon} />
              </TableCell>
              <TableCell className="text-muted-foreground">{tx.paymentMethod ?? "—"}</TableCell>
              <TableCell className="text-right"><Amount tx={tx} currency={currency} /></TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${tx.title}`} onClick={() => onEdit(tx)}><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Duplicate ${tx.title}`} onClick={() => onDuplicate(tx)}><Copy /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${tx.title}`} onClick={() => onDelete(tx)}><Trash2 /></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
