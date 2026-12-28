import Link from "next/link";
import { Change } from "@/components/portfolio/Change";
import { StatCard } from "@/components/shared/Page";
import { Badge } from "@/components/ui/badge";
import type { DashboardData } from "@/lib/api-types";
import { formatMoney, formatPercent, formatSignedMoney } from "@/lib/money";

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="grid rounded-xl transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring">
      {children}
    </Link>
  );
}

export function KpiCards({ data }: { data: DashboardData }) {
  const currency = data.baseCurrency;
  const p = data.portfolioSummary;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <CardLink href={`/income?month=${data.month}`}>
        <StatCard label="Income" value={formatMoney(data.totalIncomeCents, currency)} />
      </CardLink>
      <CardLink href={`/expenses?month=${data.month}`}>
        <StatCard
          label="Expenses"
          value={formatMoney(data.totalExpensesCents, currency)}
          hint={data.excludedCount > 0 && `${data.excludedCount} excluded not counted`}
        />
      </CardLink>
      <CardLink href={`/cash-flow?month=${data.month}`}>
        <StatCard
          label="Net cash flow"
          value={formatSignedMoney(data.netCashFlowCents, currency)}
          hint={data.savingsRatePct !== null && <Badge variant="secondary">Savings rate {formatPercent(data.savingsRatePct)}</Badge>}
        />
      </CardLink>
      <StatCard
        label="Portfolio value"
        value={formatMoney(p.totalValueCents, currency)}
        hint={
          <>
            Today <Change cents={p.totalDailyChangeCents} pct={p.totalDailyChangePct} currency={currency} />
            {p.hasStaleOrErrors && <span className="block">Some prices are missing or out of date</span>}
          </>
        }
      />
    </div>
  );
}
