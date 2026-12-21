"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PostDialog } from "@/components/recurring/PostDialog";
import { RecurringDueBanner } from "@/components/recurring/RecurringDueBanner";
import { RecurringFormDialog } from "@/components/recurring/RecurringFormDialog";
import { RecurringTable } from "@/components/recurring/RecurringTable";
import { ConfirmDialog, type Confirmation } from "@/components/shared/ConfirmDialog";
import { EmptyState, ErrorNote, PageHeader, StatCard } from "@/components/shared/Page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RecurringList, RuleView } from "@/lib/api-types";
import { api, errorMessage, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { useCurrency } from "@/lib/use-currency";

export default function RecurringPage() {
  const { data, error, reload } = useApi<RecurringList>("/api/recurring");
  const [form, setForm] = useState<{ rule?: RuleView } | null>(null);
  const [posting, setPosting] = useState<RuleView | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const currency = useCurrency();
  const money = (cents = 0) => formatMoney(cents, currency);
  const add = <Button onClick={() => setForm({})}><Plus /> Add recurring item</Button>;

  return (
    <>
      <PageHeader title="Recurring" subtitle="Bills, subscriptions and regular income">{add}</PageHeader>
      {error && <ErrorNote message={error} onRetry={reload} />}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard loading={!data} label="Monthly fixed expenses" value={money(data?.summary.totalMonthlyExpensesCents)} />
        <StatCard loading={!data} label="Annual fixed expenses" value={money(data?.summary.totalAnnualExpensesCents)} />
        <StatCard loading={!data} label="Monthly subscriptions" value={money(data?.summary.totalMonthlySubscriptionsCents)} />
        <StatCard loading={!data} label="Monthly recurring income" value={money(data?.summary.totalMonthlyIncomeCents)} />
      </div>

      {!data ? (
        !error && <Skeleton className="h-48 w-full" />
      ) : data.rules.length === 0 ? (
        <EmptyState title="No recurring items yet" action={add}>
          Add rent, subscriptions or salary once, then post each cycle with one click.
        </EmptyState>
      ) : (
        <>
          <RecurringDueBanner rules={data.rules} currency={currency} onPost={setPosting} />
          <RecurringTable
            rules={data.rules}
            currency={currency}
            onEdit={(rule) => setForm({ rule })}
            onToggle={(rule) =>
              api(`/api/recurring/${rule.id}`, "PATCH", { status: rule.status === "active" ? "paused" : "active" })
                .catch((e) => toast.error(errorMessage(e)))
            }
            onDelete={(rule) =>
              setConfirm({
                title: `Delete "${rule.name}"?`,
                description: "Transactions already posted from it are kept.",
                actionLabel: "Delete",
                run: async () => {
                  await api(`/api/recurring/${rule.id}`, "DELETE");
                  toast.success("Recurring item deleted");
                },
              })
            }
          />
        </>
      )}

      {form && <RecurringFormDialog rule={form.rule} onClose={() => setForm(null)} />}
      <PostDialog rule={posting} onClose={() => setPosting(null)} />
      <ConfirmDialog value={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
