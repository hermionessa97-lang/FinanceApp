"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field, FormDialog } from "@/components/shared/FormDialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/client";
import { priceScaledToNumber } from "@/lib/money";
import type { HoldingView } from "@/lib/portfolio";

export function HoldingFormDialog({ holding, onClose }: { holding?: HoldingView; onClose: () => void }) {
  const price = (scaled: number | null | undefined) => (scaled ? String(priceScaledToNumber(scaled)) : "");
  const [form, setForm] = useState({
    symbol: holding?.symbol ?? "",
    shares: holding ? String(holding.shares) : "",
    avgCost: price(holding?.avgCostScaled),
    currency: holding?.currencyLocked ? holding.currency : "",
    displayName: holding?.displayName ?? "",
    manualPrice: price(holding?.manualPriceScaled),
    notes: holding?.notes ?? "",
  });
  const input = (key: keyof typeof form, props: React.ComponentProps<typeof Input> = {}) => (
    <Input id={`h-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={holding ? `Edit ${holding.symbol}` : "Add holding"}
      submitLabel={holding ? "Save changes" : "Add"}
      onSubmit={async () => {
        const { symbol, ...fields } = form;
        if (holding) {
          await api(`/api/holdings/${holding.id}`, "PATCH", fields);
          toast.success("Holding saved");
          return;
        }
        const result = await api<{ fetchError?: string }>("/api/holdings", "POST", { symbol, ...fields });
        if (result.fetchError) toast.warning(`${symbol.toUpperCase()} added without a price: ${result.fetchError}`);
        else toast.success(`${symbol.toUpperCase()} added`);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        {!holding && (
          <Field label="Ticker symbol" htmlFor="h-symbol" className="col-span-2">
            {input("symbol", { autoFocus: true, placeholder: "AAPL, VOO, MC.PA", className: "uppercase" })}
          </Field>
        )}
        <Field label="Shares" htmlFor="h-shares">{input("shares", { inputMode: "decimal" })}</Field>
        <Field label="Average cost per share" htmlFor="h-avgCost">
          {input("avgCost", { inputMode: "decimal", placeholder: "Optional" })}
        </Field>
        <Field label="Currency" htmlFor="h-currency">
          {input("currency", { placeholder: holding ? `Auto (${holding.currency})` : "Auto", maxLength: 3, className: "uppercase" })}
        </Field>
        <Field label="Company name" htmlFor="h-displayName">{input("displayName", { placeholder: "Auto" })}</Field>
      </div>
      <p className="text-xs text-muted-foreground">
        Cost is in the share&apos;s own currency. For London shares enter pounds, not pence.
      </p>
      <details className="rounded-lg border px-3 py-2" open={Boolean(holding?.manualPriceScaled || holding?.notes)}>
        <summary className="cursor-pointer text-sm font-medium">Advanced: Manual Price Override &amp; Notes</summary>
        <div className="mt-3 grid gap-3">
          <Field label="Manual price (replaces the fetched price)" htmlFor="h-manualPrice">
            {input("manualPrice", { inputMode: "decimal", placeholder: "Leave empty to use market data" })}
          </Field>
          <Field label="Notes" htmlFor="h-notes">
            <Textarea id="h-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
      </details>
    </FormDialog>
  );
}
