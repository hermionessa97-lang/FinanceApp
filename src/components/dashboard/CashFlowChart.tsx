"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TOOLTIP_STYLE } from "@/components/charts/DonutChart";
import type { DashboardData } from "@/lib/api-types";
import { monthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function CashFlowChart({ series, currency }: { series: DashboardData["monthlyCashFlowSeries"]; currency: string }) {
  if (series.every((m) => m.incomeCents === 0 && m.expenseCents === 0)) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No income or expenses in these six months.</p>;
  }
  const compact = new Intl.NumberFormat(undefined, { notation: "compact" });
  const axis = { tick: { fontSize: 12, fill: "var(--muted-foreground)" }, tickLine: false, axisLine: false };
  return (
    <>
      <div className="h-60" role="img" aria-label="Monthly income and expenses, last six months">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="month" tickFormatter={(m) => monthLabel(m, "short")} {...axis} />
            <YAxis tickFormatter={(v) => compact.format(v / 100)} width={44} {...axis} />
            <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(m) => monthLabel(String(m))} cursor={{ fill: "var(--muted)" }} formatter={(v) => formatMoney(Number(v), currency)} />
            <Legend itemSorter={null} iconType="square" iconSize={10} formatter={(value) => <span className="text-xs text-foreground">{value}</span>} />
            <Bar name="Income" dataKey="incomeCents" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            <Bar name="Expenses" dataKey="expenseCents" fill="var(--series-2)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="text-muted-foreground">
              <th className="text-left font-normal">Month</th>
              <th className="text-right font-normal">Income</th>
              <th className="text-right font-normal">Expenses</th>
            </tr>
          </thead>
          <tbody>
            {series.map((m) => (
              <tr key={m.month}>
                <td>{monthLabel(m.month)}</td>
                <td className="text-right tabular-nums">{formatMoney(m.incomeCents, currency)}</td>
                <td className="text-right tabular-nums">{formatMoney(m.expenseCents, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
