"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TOOLTIP_STYLE } from "@/components/charts/DonutChart";
import type { PortfolioSnapshot } from "@/db/schema";
import { displayDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function PortfolioHistoryChart({ history, currency }: { history: PortfolioSnapshot[]; currency: string }) {
  if (history.length < 2) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        History starts building today. The line appears after snapshots on two different days.
      </p>
    );
  }
  const compact = new Intl.NumberFormat(undefined, { notation: "compact" });
  return (
    <>
      <div className="h-56" role="img" aria-label="Portfolio value over time">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={32} />
            <YAxis tickFormatter={(v) => compact.format(v / 100)} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={48} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(d) => displayDate(String(d))}
              formatter={(v) => [formatMoney(Number(v), currency), "Value"]}
            />
            <Line dataKey="totalValueCents" stroke="var(--series-1)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>
            {[...history].reverse().map((s) => (
              <tr key={s.date}>
                <td>{displayDate(s.date)}</td>
                <td className="text-right tabular-nums">{formatMoney(s.totalValueCents, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
