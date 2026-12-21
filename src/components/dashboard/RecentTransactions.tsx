import { CategoryChip } from "@/components/shared/CategoryIcon";
import { Amount } from "@/components/transactions/TransactionTable";
import type { TransactionView } from "@/lib/api-types";
import { displayDate } from "@/lib/dates";

export function RecentTransactions({ items, currency }: { items: TransactionView[]; currency: string }) {
  return (
    <ul className="divide-y">
      {items.map((tx) => (
        <li key={tx.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
          <span className="min-w-32 flex-1">
            <span className="block font-medium">{tx.title}</span>
            <span className="text-xs text-muted-foreground">{displayDate(tx.date)}</span>
          </span>
          <CategoryChip name={tx.categoryName} color={tx.categoryColor} icon={tx.categoryIcon} />
          <span className="w-28 text-right"><Amount tx={tx} currency={currency} /></span>
        </li>
      ))}
    </ul>
  );
}
