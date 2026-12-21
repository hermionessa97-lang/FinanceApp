"use client";

import { DonutChart, foldSlices } from "@/components/charts/DonutChart";
import type { HoldingView } from "@/lib/portfolio";

export function AllocationChart({ holdings, currency }: { holdings: HoldingView[]; currency: string }) {
  const slices = foldSlices(
    holdings
      .filter((h) => (h.marketValueBaseCents ?? 0) > 0)
      .map((h) => ({ name: h.symbol, value: h.marketValueBaseCents!, color: "" })),
  ).map((s, i) => ({ ...s, color: s.color || `var(--series-${i + 1})` }));

  if (slices.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Allocation appears once a holding has a price.</p>;
  }
  return <DonutChart slices={slices} currency={currency} label="Portfolio allocation by holding" />;
}
