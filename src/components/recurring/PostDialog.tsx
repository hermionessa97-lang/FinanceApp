"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Field, FormDialog } from "@/components/shared/FormDialog";
import { Input } from "@/components/ui/input";
import type { RuleView } from "@/lib/api-types";
import { api, errorMessage } from "@/lib/client";
import { displayDate, todayLocal } from "@/lib/dates";

/** Quick confirm: amount and date can be tweaked without changing the rule. */
export function PostDialog({ rule, onClose }: { rule: RuleView | null; onClose: () => void }) {
  return rule ? <Form key={`${rule.id}-${rule.nextDueDate}`} rule={rule} onClose={onClose} /> : null;
}

function Form({ rule, onClose }: { rule: RuleView; onClose: () => void }) {
  const today = todayLocal();
  const [amount, setAmount] = useState((rule.amountCents / 100).toFixed(2));
  const [date, setDate] = useState(rule.nextDueDate < today ? rule.nextDueDate : today);

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Post ${rule.name}`}
      description={`Due ${displayDate(rule.nextDueDate)}. Adds a transaction and moves to the next cycle.`}
      submitLabel="Post transaction"
      onSubmit={async () => {
        await api(`/api/recurring/${rule.id}/post`, "POST", { amount, date, expectedDueDate: rule.nextDueDate });
        toast.success(`${rule.name} posted`);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount" htmlFor="post-amount">
          <Input id="post-amount" autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Date" htmlFor="post-date">
          <Input id="post-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
    </FormDialog>
  );
}

export function skipCycle(rule: RuleView) {
  return api(`/api/recurring/${rule.id}/skip`, "POST", { expectedDueDate: rule.nextDueDate })
    .then(() => toast.success(`${rule.name}: skipped ${displayDate(rule.nextDueDate)}`))
    .catch((e) => toast.error(errorMessage(e)));
}
