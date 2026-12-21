import { formatPercent, formatSignedMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Gain or loss. The sign carries the meaning; color only reinforces it. */
export function Change({ cents, pct, currency, className }: { cents: number | null; pct?: number | null; currency: string; className?: string }) {
  if (cents === null) return <span className={cn("text-muted-foreground", className)}>—</span>;
  return (
    <span className={cn("tabular-nums", cents > 0 && "text-positive", cents < 0 && "text-negative", className)}>
      {formatSignedMoney(cents, currency)}
      {pct !== null && pct !== undefined && <span className="ml-1 text-xs">({formatPercent(pct, true)})</span>}
    </span>
  );
}
