"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { CashFlowChart } from "@/components/dashboard/CashFlowChart";
import { CategoryBreakdownChart } from "@/components/dashboard/CategoryBreakdownChart";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { TopHoldings } from "@/components/dashboard/TopHoldings";
import { UpcomingBills } from "@/components/dashboard/UpcomingBills";
import { useQuickAdd } from "@/components/layout/QuickAddModal";
import { PostDialog } from "@/components/recurring/PostDialog";
import { EmptyState, ErrorNote, PageHeader } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardData, RuleView } from "@/lib/api-types";
import { useApi } from "@/lib/client";
import { currentMonth, monthLabel, shiftMonth } from "@/lib/dates";
import { useMounted } from "@/lib/use-mounted";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [month, setMonth] = useState(() => currentMonth());
  const { data, error, loading, reload } = useApi<DashboardData>(`/api/dashboard?month=${month}`);
  const [posting, setPosting] = useState<RuleView | null>(null);
  const quickAdd = useQuickAdd();
  // The server does not know the reader's locale, so dates render after mounting.
  const mounted = useMounted();
  const empty = data && data.recentTransactions.length === 0;

  return (
    <>
      <PageHeader title="Dashboard">
        <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft /></Button>
        <span className="min-w-36 text-center text-sm font-medium" aria-live="polite">{mounted && monthLabel(month)}</span>
        <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight /></Button>
      </PageHeader>

      {error && <ErrorNote message={error} onRetry={reload} />}

      {!data ? (
        !error && <Skeleton className="h-96 w-full" />
      ) : (
        <div className={loading ? "grid grid-cols-1 gap-4 opacity-60" : "grid grid-cols-1 gap-4"}>
          {empty && (
            <EmptyState title="Start with your first transaction" action={<Button onClick={quickAdd}><Plus /> Add transaction</Button>}>
              Or set up <Link href="/recurring" className="underline">recurring bills</Link> and{" "}
              <Link href="/portfolio" className="underline">holdings</Link>.
            </EmptyState>
          )}
          <KpiCards data={data} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Monthly cash flow"><CashFlowChart series={data.monthlyCashFlowSeries} currency={data.baseCurrency} /></Section>
            <Section title="Spending by category"><CategoryBreakdownChart rows={data.categoryBreakdown} currency={data.baseCurrency} /></Section>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Upcoming bills & subscriptions"><UpcomingBills rules={data.upcomingBills} currency={data.baseCurrency} onPost={setPosting} /></Section>
            <Section title="Top holdings"><TopHoldings holdings={data.portfolioSummary.topHoldings} currency={data.baseCurrency} /></Section>
          </div>
          {!empty && (
            <Section title="Recent transactions"><RecentTransactions items={data.recentTransactions} currency={data.baseCurrency} /></Section>
          )}
        </div>
      )}

      <PostDialog rule={posting} onClose={() => setPosting(null)} />
    </>
  );
}
