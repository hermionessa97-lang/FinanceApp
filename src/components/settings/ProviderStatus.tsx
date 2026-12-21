"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SettingsData } from "@/lib/api-types";
import { api, errorMessage, useApi } from "@/lib/client";
import { relativeTime } from "@/lib/dates";
import type { PortfolioData } from "@/lib/market-data/service";

async function saveRate(pair: string, rate: string | null) {
  try {
    await api("/api/settings", "PATCH", { fxRates: [{ pair, rate }] });
    toast.success(rate === null ? `${pair} override removed` : `${pair} saved`);
    return true;
  } catch (e) {
    toast.error(errorMessage(e));
    return false;
  }
}

function RateRow({ pair, stored }: { pair: string; stored?: SettingsData["fxRates"][number] }) {
  const [value, setValue] = useState<string | null>(null);
  const label = pair.replace("_", " → ");
  return (
    <TableRow>
      <TableCell className="font-medium">{label}</TableCell>
      <TableCell>
        <Input
          className="w-32"
          inputMode="decimal"
          aria-label={`Rate for ${label}`}
          placeholder="No rate"
          value={value ?? (stored ? String(stored.rate) : "")}
          onChange={(e) => setValue(e.target.value)}
        />
      </TableCell>
      <TableCell>
        {!stored ? <Badge variant="destructive">Missing</Badge> : (
          <>
            <Badge variant={stored.isManual ? "default" : "secondary"}>{stored.isManual ? "Manual" : "Fetched"}</Badge>{" "}
            <span className="text-xs text-muted-foreground">{relativeTime(stored.fetchedAt)}</span>
          </>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        <Button size="sm" variant="outline" disabled={value === null} onClick={async () => (await saveRate(pair, value)) && setValue(null)}>
          Set manual
        </Button>{" "}
        {stored?.isManual && (
          <Button size="sm" variant="ghost" onClick={() => saveRate(pair, null)}>Use market rate</Button>
        )}
      </TableCell>
    </TableRow>
  );
}

export function ProviderStatus({ data }: { data: SettingsData }) {
  const { data: portfolio } = useApi<PortfolioData>("/api/portfolio");
  const base = data.settings.baseCurrency;
  // Stored rates into the base currency, plus pairs holdings need but lack.
  const needed = (portfolio?.holdings ?? [])
    .flatMap((h) => [h.currency, h.priceCurrency])
    .filter((c) => c !== base)
    .map((c) => `${c}_${base}`);
  const pairs = [...new Set([...needed, ...data.fxRates.filter((r) => r.pair.endsWith(`_${base}`)).map((r) => r.pair)])].sort();
  const { name, apiKeyRequired, apiKeyConfigured } = data.provider;

  return (
    <Card id="fx">
      <CardHeader><CardTitle>Market data &amp; FX</CardTitle></CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm">
          Provider: <Badge variant="secondary">{name}</Badge>{" "}
          {apiKeyRequired
            ? apiKeyConfigured
              ? "API key configured."
              : "API key missing: set TWELVE_DATA_API_KEY in .env and restart."
            : "No API key needed."}
        </p>
        {pairs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No exchange rates needed: every holding is in {base}.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pair</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Source</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pairs.map((pair) => <RateRow key={pair} pair={pair} stored={data.fxRates.find((r) => r.pair === pair)} />)}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
