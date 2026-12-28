"use client";

import { ArrowLeft, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { useQuickAdd } from "@/components/layout/QuickAddModal";
import { ConfirmDialog, type Confirmation } from "@/components/shared/ConfirmDialog";
import { EmptyState, ErrorNote, PageHeader, StatCard } from "@/components/shared/Page";
import { DEFAULT_FILTERS, toQuery, TransactionFilters, type Filters } from "@/components/transactions/TransactionFilters";
import { TransactionFormDialog, type TransactionDraft } from "@/components/transactions/TransactionFormDialog";
import { TransactionTable } from "@/components/transactions/TransactionTable";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category, TransactionPage } from "@/lib/api-types";
import { api, useApi } from "@/lib/client";
import { currentMonth, monthRange, todayLocal } from "@/lib/dates";
import { formatMoney, formatSignedMoney } from "@/lib/money";
import { useCurrency } from "@/lib/use-currency";

const VIEWS = {
  all: { title: "Transactions", subtitle: "Income and expenses", type: "", add: [] },
  income: { title: "Income", subtitle: "Money coming in", type: "income", add: ["income"] },
  expense: { title: "Expenses", subtitle: "Money going out", type: "expense", add: ["expense"] },
  cashflow: { title: "Net cash flow", subtitle: "Income minus expenses", type: "", add: ["income", "expense"] },
} as const;

function initialFilters(type: Filters["type"], month?: string): Filters {
  const base = { ...DEFAULT_FILTERS, type };
  if (!month || month === currentMonth()) return base;
  return { ...base, preset: "custom", ...monthRange(month) };
}

/** The transaction list, either complete or narrowed to what one dashboard figure counts. */
export function TransactionsView({ view = "all", month }: { view?: keyof typeof VIEWS; month?: string }) {
  const { title, subtitle, type, add } = VIEWS[view];
  const [filters, setFilters] = useState<Filters>(() => initialFilters(type, month));
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<TransactionDraft | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const quickAdd = useQuickAdd();
  const currency = useCurrency();

  const query = useDeferredValue(toQuery(filters).toString());
  const list = useApi<TransactionPage>(`/api/transactions?${query}&page=${page}`);
  const { data: categories = [] } = useApi<Category[]>("/api/categories?includeArchived=true");

  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  // Deleting the last row of the last page must not leave an empty page.
  if (data && !list.loading && page > pages) setPage(pages);
  const filtered = toQuery({ ...filters, type: "", preset: "all" }).toString() !== "sort=date_desc";
  // An entry added while looking at another month is dated inside it, so it shows up here.
  const date = month && month !== currentMonth() ? monthRange(month).from : todayLocal();
  const addButtons = add.length ? (
    add.map((kind) => (
      <Button key={kind} onClick={() => setDraft({ mode: "create", type: kind, date })}>
        <Plus /> Add {kind}
      </Button>
    ))
  ) : (
    <Button onClick={quickAdd}><Plus /> Add transaction</Button>
  );

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        {view !== "all" && (
          <Button variant="ghost" asChild>
            <Link href="/"><ArrowLeft /> Dashboard</Link>
          </Button>
        )}
        <Button variant="outline" asChild>
          <a href={`/api/transactions/export?${query}`} download>
            <Download /> Export CSV
          </a>
        </Button>
        {addButtons}
      </PageHeader>

      <TransactionFilters
        value={filters}
        categories={categories}
        lockType={Boolean(type)}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />

      {list.error && <ErrorNote message={list.error} onRetry={list.reload} />}

      {data && (
        <div className={type ? "mb-4 grid gap-2" : "mb-4 grid grid-cols-3 gap-2 sm:gap-3"}>
          {type !== "expense" && <StatCard label="Income" value={formatMoney(data.summary.incomeCents, currency)} />}
          {type !== "income" && <StatCard
            label="Expenses"
            value={formatMoney(data.summary.expenseCents, currency)}
            hint={data.summary.excludedCount > 0 && `${data.summary.excludedCount} excluded not counted`}
          />}
          {!type && <StatCard label="Net" value={formatSignedMoney(data.summary.netCents, currency)} />}
        </div>
      )}

      {!data ? (
        !list.error && <Skeleton className="h-64 w-full" />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filtered ? "No transactions match these filters" : "No transactions in this period"}
          action={<div className="flex flex-wrap justify-center gap-2">{addButtons}</div>}
        >
          {filters.preset !== "all" && "Switch the date range to All time to see older entries."}
        </EmptyState>
      ) : (
        <>
          <TransactionTable
            items={data.items}
            currency={currency}
            onEdit={(source) => setDraft({ mode: "edit", source })}
            onDuplicate={(source) => setDraft({ mode: "duplicate", source })}
            onDelete={(tx) =>
              setConfirm({
                title: "Delete this transaction?",
                description: `${tx.title}, ${formatMoney(tx.amountCents, currency)}. This cannot be undone.`,
                actionLabel: "Delete",
                run: async () => {
                  await api(`/api/transactions/${tx.id}`, "DELETE");
                  toast.success("Transaction deleted");
                },
              })
            }
          />
          <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
            <span>{data.total} {data.total === 1 ? "transaction" : "transactions"}</span>
            {pages > 1 && (
              <span className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                Page {page} of {pages}
                <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
              </span>
            )}
          </div>
        </>
      )}

      <TransactionFormDialog draft={draft} onClose={() => setDraft(null)} />
      <ConfirmDialog value={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
