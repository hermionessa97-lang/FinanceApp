"use client";

import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AllocationChart } from "@/components/portfolio/AllocationChart";
import { Change } from "@/components/portfolio/Change";
import { HoldingFormDialog } from "@/components/portfolio/HoldingFormDialog";
import { HoldingsTable } from "@/components/portfolio/HoldingsTable";
import { PortfolioHistoryChart } from "@/components/portfolio/PortfolioHistoryChart";
import { ConfirmDialog, type Confirmation } from "@/components/shared/ConfirmDialog";
import { EmptyState, ErrorNote, PageHeader, StatCard } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { RefreshResult } from "@/lib/market-data/service";
import type { PortfolioData } from "@/lib/market-data/service";
import { api, errorMessage, useApi } from "@/lib/client";
import { relativeTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { HoldingView } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

export default function PortfolioPage() {
  const { data, error, reload } = useApi<PortfolioData>("/api/portfolio");
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<{ holding?: HoldingView } | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const autoRefreshed = useRef(false);

  const refresh = useCallback(async (force: boolean) => {
    setRefreshing(true);
    try {
      const result = await api<RefreshResult>(`/api/portfolio/refresh${force ? "?force=true" : ""}`, "POST");
      setErrors(Object.fromEntries(result.failed.map((f) => [f.symbol, f.error])));
      const summary = `${result.updated} updated, ${result.failed.length} failed`;
      if (result.failed.length) toast.warning(summary, { description: result.failed.map((f) => f.symbol).join(", ") });
      else if (force) toast.success(summary);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setRefreshing(false);
    }
  }, []);

  // One automatic, non-forced refresh per visit when something is out of date.
  useEffect(() => {
    if (!data?.needsRefresh || autoRefreshed.current) return;
    autoRefreshed.current = true;
    void refresh(false);
  }, [data, refresh]);

  const currency = data?.baseCurrency ?? "USD";
  const s = data?.summary;
  const add = <Button onClick={() => setForm({})}><Plus /> Add holding</Button>;

  return (
    <>
      <PageHeader
        title="Portfolio"
        subtitle={data && `Values in ${currency} · Prices ${s?.lastFetchedAt ? `updated ${relativeTime(s.lastFetchedAt)}` : "not fetched yet"}`}
      >
        <Button variant="outline" disabled={refreshing || !data?.holdings.length} onClick={() => refresh(true)}>
          <RefreshCw className={cn(refreshing && "animate-spin")} /> Refresh Prices
        </Button>
        {add}
      </PageHeader>

      {error && <ErrorNote message={error} onRetry={reload} />}

      {!data ? (
        !error && <Skeleton className="h-64 w-full" />
      ) : data.holdings.length === 0 ? (
        <EmptyState title="No holdings yet" action={add}>
          Enter a ticker and a share count. The latest closing price is fetched for you.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {s!.missingFxCount + s!.missingPriceCount > 0 && (
            <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
              Totals are incomplete:{" "}
              {[
                s!.missingPriceCount && `${s!.missingPriceCount} without a price`,
                s!.missingFxCount && `${s!.missingFxCount} without an exchange rate`,
              ].filter(Boolean).join(", ")}
              .{" "}
              {s!.missingFxCount > 0 && <><Link href="/settings#fx" className="underline">Set a manual FX rate</Link>.</>}{" "}
              Value history pauses until this is fixed.
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total value" value={formatMoney(s!.totalValueCents, currency)} />
            <StatCard label="Daily change" value={<Change cents={s!.totalDailyChangeCents} pct={s!.totalDailyChangePct} currency={currency} />} />
            <StatCard label="Unrealized P&L" value={<Change cents={s!.totalPnlCents} pct={s!.totalPnlPct} currency={currency} />} />
            <StatCard label="Cost basis" value={s!.totalCostCents === null ? "—" : formatMoney(s!.totalCostCents, currency)} />
          </div>
          <HoldingsTable
            holdings={data.holdings}
            baseCurrency={currency}
            errors={errors}
            onEdit={(holding) => setForm({ holding })}
            onDelete={(holding) =>
              setConfirm({
                title: `Delete ${holding.symbol}?`,
                description: "Past value history is kept.",
                actionLabel: "Delete",
                run: async () => {
                  await api(`/api/holdings/${holding.id}`, "DELETE");
                  toast.success(`${holding.symbol} deleted`);
                },
              })
            }
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Allocation</CardTitle></CardHeader>
              <CardContent><AllocationChart holdings={data.holdings} currency={currency} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Value history</CardTitle></CardHeader>
              <CardContent><PortfolioHistoryChart history={data.history} currency={currency} /></CardContent>
            </Card>
          </div>
        </div>
      )}

      {form && <HoldingFormDialog holding={form.holding} onClose={() => setForm(null)} />}
      <ConfirmDialog value={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
