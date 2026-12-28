"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Category } from "@/lib/api-types";
import { currentMonth, monthRange, shiftMonth, todayLocal } from "@/lib/dates";
import { PAYMENT_METHODS, SORTS } from "@/lib/validators";

export const PRESETS = {
  thisMonth: "This month",
  lastMonth: "Last month",
  thisYear: "This year",
  all: "All time",
  custom: "Custom",
} as const;

export type Filters = {
  q: string;
  type: "" | "income" | "expense";
  categoryId: string;
  paymentMethod: string;
  preset: keyof typeof PRESETS;
  from: string;
  to: string;
  sort: (typeof SORTS)[number];
};

export const DEFAULT_FILTERS: Filters = {
  q: "", type: "", categoryId: "", paymentMethod: "", preset: "thisMonth", from: "", to: "", sort: "date_desc",
};

const SORT_LABELS = {
  date_desc: "Newest first",
  date_asc: "Oldest first",
  amount_desc: "Largest first",
  amount_asc: "Smallest first",
};

function range(filters: Filters): { from: string; to: string } {
  switch (filters.preset) {
    case "thisMonth":
      return monthRange(currentMonth());
    case "lastMonth":
      return monthRange(shiftMonth(currentMonth(), -1));
    case "thisYear": {
      const year = todayLocal().slice(0, 4);
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    }
    case "all":
      return { from: "", to: "" };
    case "custom":
      return { from: filters.from, to: filters.to };
  }
}

export function toQuery(filters: Filters): URLSearchParams {
  const { preset: _preset, ...rest } = filters;
  const entries = Object.entries({ ...rest, ...range(filters) }).filter(([, v]) => v !== "");
  return new URLSearchParams(entries);
}

export function TransactionFilters({
  value,
  onChange,
  categories,
  lockType = false,
}: {
  value: Filters;
  onChange: (next: Filters) => void;
  categories: Category[];
  /** Hides the type buttons on a page that only shows one type. */
  lockType?: boolean;
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const options = categories.filter((c) => !value.type || c.type === value.type);

  return (
    <div className="mb-4 grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            className="pl-8"
            type="search"
            placeholder="Search title or notes"
            aria-label="Search"
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>
        {!lockType && <div className="flex gap-1" role="group" aria-label="Type">
          {([["", "All"], ["income", "Income"], ["expense", "Expense"]] as const).map(([type, label]) => (
            <Button
              key={label}
              variant={value.type === type ? "default" : "outline"}
              aria-pressed={value.type === type}
              onClick={() => set({ type, categoryId: "" })}
            >
              {label}
            </Button>
          ))}
        </div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Category" value={value.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
          <NativeSelectOption value="">All categories</NativeSelectOption>
          {options.map((c) => (
            <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Payment method" value={value.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value })}>
          <NativeSelectOption value="">Any method</NativeSelectOption>
          {PAYMENT_METHODS.map((m) => (
            <NativeSelectOption key={m} value={m}>{m}</NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Date range" value={value.preset} onChange={(e) => set({ preset: e.target.value as Filters["preset"] })}>
          {Object.entries(PRESETS).map(([key, label]) => (
            <NativeSelectOption key={key} value={key}>{label}</NativeSelectOption>
          ))}
        </NativeSelect>
        {value.preset === "custom" && (
          <>
            <Input type="date" aria-label="From date" className="w-40" value={value.from} onChange={(e) => set({ from: e.target.value })} />
            <Input type="date" aria-label="To date" className="w-40" value={value.to} onChange={(e) => set({ to: e.target.value })} />
          </>
        )}
        <NativeSelect aria-label="Sort" value={value.sort} onChange={(e) => set({ sort: e.target.value as Filters["sort"] })}>
          {SORTS.map((s) => (
            <NativeSelectOption key={s} value={s}>{SORT_LABELS[s]}</NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
