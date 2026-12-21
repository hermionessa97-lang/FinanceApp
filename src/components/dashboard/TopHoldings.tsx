import Link from "next/link";
import { Change } from "@/components/portfolio/Change";
import { formatMoney } from "@/lib/money";
import type { HoldingView } from "@/lib/portfolio";

export function TopHoldings({ holdings, currency }: { holdings: HoldingView[]; currency: string }) {
  if (holdings.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No holdings yet. <Link href="/portfolio" className="underline">Add one</Link>
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {holdings.map((h) => (
        <li key={h.id} className="flex items-center gap-3 py-2 text-sm">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{h.symbol}</span>
            <span className="block truncate text-xs text-muted-foreground">{h.displayName}</span>
          </span>
          <Change cents={h.dailyChangeBaseCents} currency={currency} />
          <span className="w-28 text-right tabular-nums">
            {h.marketValueBaseCents === null ? "—" : formatMoney(h.marketValueBaseCents, currency)}
          </span>
        </li>
      ))}
    </ul>
  );
}
