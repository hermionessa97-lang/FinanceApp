"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field, FormDialog } from "@/components/shared/FormDialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { Category, RuleView } from "@/lib/api-types";
import { api, useApi } from "@/lib/client";
import { todayLocal } from "@/lib/dates";
import { FREQUENCY_LABELS } from "@/lib/recurring";
import { FREQUENCIES } from "@/lib/validators";

export function RecurringFormDialog({ rule, onClose }: { rule?: RuleView; onClose: () => void }) {
  const { data: categories = [] } = useApi<Category[]>("/api/categories?includeArchived=true");
  const [form, setForm] = useState({
    type: rule?.type ?? ("expense" as "income" | "expense"),
    name: rule?.name ?? "",
    amount: rule ? (rule.amountCents / 100).toFixed(2) : "",
    categoryId: rule ? String(rule.categoryId) : "",
    frequency: rule?.frequency ?? ("monthly" as (typeof FREQUENCIES)[number]),
    nextDueDate: rule?.nextDueDate ?? todayLocal(),
    notes: rule?.notes ?? "",
  });
  const options = categories.filter(
    (c) => c.type === form.type && (!c.isArchived || String(c.id) === form.categoryId),
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={rule ? "Edit recurring item" : "Add recurring item"}
      submitLabel={rule ? "Save changes" : "Add"}
      onSubmit={async () => {
        if (rule) await api(`/api/recurring/${rule.id}`, "PATCH", form);
        else await api("/api/recurring", "POST", form);
        toast.success("Saved");
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" htmlFor="rule-type">
          <NativeSelect id="rule-type" className="w-full" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type, categoryId: "" })}>
            <NativeSelectOption value="expense">Expense</NativeSelectOption>
            <NativeSelectOption value="income">Income</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field label="Category" htmlFor="rule-category">
          <NativeSelect id="rule-category" className="w-full" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
            <NativeSelectOption value="">Choose…</NativeSelectOption>
            {options.map((c) => <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>)}
          </NativeSelect>
        </Field>
        <Field label="Name" htmlFor="rule-name" className="col-span-2">
          <Input id="rule-name" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Amount" htmlFor="rule-amount">
          <Input id="rule-amount" inputMode="decimal" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </Field>
        <Field label="Frequency" htmlFor="rule-frequency">
          <NativeSelect id="rule-frequency" className="w-full" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value as typeof form.frequency })}>
            {FREQUENCIES.map((f) => <NativeSelectOption key={f} value={f}>{FREQUENCY_LABELS[f]}</NativeSelectOption>)}
          </NativeSelect>
        </Field>
        <Field label="Next due date" htmlFor="rule-due" className="col-span-2">
          <Input id="rule-due" type="date" value={form.nextDueDate} onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })} />
        </Field>
      </div>
      <Field label="Notes" htmlFor="rule-notes">
        <Textarea id="rule-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>
    </FormDialog>
  );
}
