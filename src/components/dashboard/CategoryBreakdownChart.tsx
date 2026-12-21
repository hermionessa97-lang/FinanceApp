"use client";

import { DonutChart, foldSlices } from "@/components/charts/DonutChart";
import type { DashboardData } from "@/lib/api-types";

export function CategoryBreakdownChart({ rows, currency }: { rows: DashboardData["categoryBreakdown"]; currency: string }) {
  if (rows.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No spending recorded this month.</p>;
  }
  const slices = foldSlices(rows.map((r) => ({ name: r.name, value: r.amountCents, color: r.color })));
  return <DonutChart slices={slices} currency={currency} label="Spending by category" />;
}
