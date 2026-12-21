"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { displayDate, relativeTime } from "@/lib/dates";
import { formatMoney, formatPercent, formatPrice } from "@/lib/money";
import type { HoldingView } from "@/lib/portfolio";
import { Change } from "./Change";

function Flag({ label, tip, variant = "outline" }: { label: string; tip: string; variant?: "outline" | "destructive" | "secondary" }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={`${label}: ${tip}`}>
          <Badge variant={variant}>{label}</Badge>
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{tip}</TooltipContent>
    </Tooltip>
  );
}

export function HoldingsTable({
  holdings,
  baseCurrency,
  errors,
  onEdit,
  onDelete,
}: {
  holdings: HoldingView[];
  baseCurrency: string;
  /** Failures from the latest refresh, by symbol; covers tickers that never had a price. */
  errors: Record<string, string>;
  onEdit: (holding: HoldingView) => void;
  onDelete: (holding: HoldingView) => void;
}) {
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ticker</TableHead>
            <TableHead className="text-right">Shares</TableHead>
            <TableHead className="text-right">Avg cost</TableHead>
            <TableHead className="text-right">Latest close</TableHead>
            <TableHead className="text-right">Daily change</TableHead>
            <TableHead className="text-right">Market value</TableHead>
            <TableHead className="text-right">Unrealized P&amp;L</TableHead>
            <TableHead className="text-right">Weight</TableHead>
            <TableHead><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {holdings.map((h) => {
            const error = errors[h.symbol] ?? h.lastError;
            return (
              <TableRow key={h.id}>
                <TableCell>
                  <div className="font-medium">{h.symbol}</div>
                  {h.displayName && <div className="max-w-44 truncate text-xs text-muted-foreground">{h.displayName}</div>}
                  {error && h.priceScaled === null && <div className="max-w-56 text-xs whitespace-normal text-destructive">{error}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{h.shares.toLocaleString(undefined, { maximumFractionDigits: 6 })}</TableCell>
                <TableCell className="text-right tabular-nums">{h.avgCostScaled ? formatPrice(h.avgCostScaled, h.currency) : "—"}</TableCell>
                <TableCell className="text-right">
                  {h.priceScaled === null ? (
                    <Button variant="link" size="sm" onClick={() => onEdit(h)}>Set manual price</Button>
                  ) : (
                    <>
                      <div className="tabular-nums">{formatPrice(h.priceScaled, h.priceCurrency)}</div>
                      <div className="flex justify-end gap-1 text-xs text-muted-foreground">
                        {h.priceDate && displayDate(h.priceDate)}
                        {h.source === "manual" && <Flag label="Manual" variant="secondary" tip="You set this price. Clear it to use market data." />}
                        {h.stale && (
                          <Flag
                            label={error ? "Error" : "Stale"}
                            variant={error ? "destructive" : "outline"}
                            tip={`${error ? `${error}. ` : ""}Last fetched ${h.fetchedAt ? relativeTime(h.fetchedAt) : "never"}.`}
                          />
                        )}
                      </div>
                    </>
                  )}
                </TableCell>
                <TableCell className="text-right"><Change cents={h.dailyChangeBaseCents} pct={h.dailyChangePct} currency={baseCurrency} /></TableCell>
                <TableCell className="text-right">
                  {h.marketValueBaseCents !== null ? (
                    <>
                      <div className="tabular-nums">{formatMoney(h.marketValueBaseCents, baseCurrency)}</div>
                      {h.priceCurrency !== baseCurrency && (
                        <div className="text-xs text-muted-foreground tabular-nums">{formatMoney(h.marketValueNativeCents!, h.priceCurrency)}</div>
                      )}
                    </>
                  ) : h.marketValueNativeCents !== null ? (
                    <div className="tabular-nums text-muted-foreground">{formatMoney(h.marketValueNativeCents, h.priceCurrency)}</div>
                  ) : (
                    "—"
                  )}
                  {h.missingFx && <Flag label="No FX rate" variant="destructive" tip={`Not counted in totals. Set a rate to ${baseCurrency} in Settings.`} />}
                </TableCell>
                <TableCell className="text-right"><Change cents={h.unrealizedPnlBaseCents} pct={h.unrealizedPnlPct} currency={baseCurrency} /></TableCell>
                <TableCell className="text-right tabular-nums">{h.allocationPct === null ? "—" : formatPercent(h.allocationPct)}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${h.symbol}`} onClick={() => onEdit(h)}><Pencil /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${h.symbol}`} onClick={() => onDelete(h)}><Trash2 /></Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
