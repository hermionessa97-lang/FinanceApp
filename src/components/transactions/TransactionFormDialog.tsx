"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field, FormDialog } from "@/components/shared/FormDialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Category, TransactionView } from "@/lib/api-types";
import { api, useApi } from "@/lib/client";
import { todayLocal } from "@/lib/dates";
import { PAYMENT_METHODS } from "@/lib/validators";

export type TransactionDraft = {
  mode: "create" | "edit" | "duplicate";
  source?: TransactionView;
  /** Starting values for a new entry. */
  type?: "income" | "expense";
  date?: string;
};

export function TransactionFormDialog({ draft, onClose }: { draft: TransactionDraft | null; onClose: () => void }) {
  // Remount per draft so the form starts from fresh values each time it opens.
  return draft ? <Form key={`${draft.mode}-${draft.source?.id ?? "new"}`} draft={draft} onClose={onClose} /> : null;
}

function Form({ draft: { mode, source, type, date }, onClose }: { draft: TransactionDraft; onClose: () => void }) {
  const { data: categories = [] } = useApi<Category[]>("/api/categories?includeArchived=true");
  const [form, setForm] = useState({
    type: source?.type ?? type ?? ("expense" as "income" | "expense"),
    title: source?.title ?? "",
    amount: source ? (source.amountCents / 100).toFixed(2) : "",
    date: mode === "edit" && source ? source.date : (date ?? todayLocal()),
    categoryId: source ? String(source.categoryId) : "",
    paymentMethod: source?.paymentMethod ?? "",
    notes: source?.notes ?? "",
    excludeFromSpending: source?.excludeFromSpending ?? false,
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const options = categories.filter(
    (c) => c.type === form.type && (!c.isArchived || String(c.id) === form.categoryId),
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={mode === "edit" ? "Edit transaction" : mode === "duplicate" ? "Duplicate transaction" : "Add transaction"}
      submitLabel={mode === "edit" ? "Save changes" : "Add"}
      onSubmit={async () => {
        if (mode === "edit") await api(`/api/transactions/${source!.id}`, "PATCH", form);
        else await api("/api/transactions", "POST", form);
        toast.success(mode === "edit" ? "Transaction saved" : "Transaction added");
      }}
    >
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Type">
        {(["expense", "income"] as const).map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={form.type === type}
            className="rounded-md py-1.5 text-sm capitalize aria-checked:bg-background aria-checked:font-medium aria-checked:shadow-sm"
            onClick={() => setForm((f) => ({ ...f, type, categoryId: f.type === type ? f.categoryId : "" }))}
          >
            {type}
          </button>
        ))}
      </div>
      <Field label="Title / payee" htmlFor="tx-title">
        <Input id="tx-title" autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount" htmlFor="tx-amount">
          <Input id="tx-amount" inputMode="decimal" placeholder="0.00" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
        </Field>
        <Field label="Date" htmlFor="tx-date">
          <Input id="tx-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Category" htmlFor="tx-category">
          <NativeSelect id="tx-category" className="w-full" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
            <NativeSelectOption value="">Choose…</NativeSelectOption>
            {options.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Payment method" htmlFor="tx-method">
          <Input id="tx-method" list="payment-methods" value={form.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)} />
          <datalist id="payment-methods">
            {PAYMENT_METHODS.map((m) => <option key={m} value={m} />)}
          </datalist>
        </Field>
      </div>
      <Field label="Notes" htmlFor="tx-notes">
        <Textarea id="tx-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      {form.type === "expense" && (
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={form.excludeFromSpending} onCheckedChange={(v) => set("excludeFromSpending", v)} />
          Exclude from spending totals
        </label>
      )}
    </FormDialog>
  );
}
