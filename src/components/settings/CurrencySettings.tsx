"use client";

import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Settings } from "@/lib/api-types";
import { api, errorMessage } from "@/lib/client";
import { THEMES } from "@/lib/validators";

const CURRENCIES = ["USD", "EUR", "GBP", "MAD", "CAD", "CHF", "AUD", "JPY"];

export function CurrencySettings({ settings }: { settings: Settings }) {
  const { setTheme } = useTheme();
  const listed = CURRENCIES.includes(settings.baseCurrency);
  const [choice, setChoice] = useState(listed ? settings.baseCurrency : "custom");
  const [custom, setCustom] = useState(listed ? "" : settings.baseCurrency);
  const [ttl, setTtl] = useState(String(settings.priceTtlHours));
  const [theme, setChosenTheme] = useState(settings.theme);

  return (
    <Card>
      <CardHeader>
        <CardTitle>General</CardTitle>
        <CardDescription>
          Changing the base currency relabels your transactions; it does not convert past amounts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={async (event) => {
            event.preventDefault();
            try {
              await api("/api/settings", "PATCH", {
                baseCurrency: choice === "custom" ? custom : choice,
                priceTtlHours: ttl,
                theme,
              });
              setTheme(theme);
              toast.success("Settings saved");
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          <Field label="Base currency" htmlFor="s-currency">
            <NativeSelect id="s-currency" className="w-full" value={choice} onChange={(e) => setChoice(e.target.value)}>
              {CURRENCIES.map((c) => <NativeSelectOption key={c} value={c}>{c}</NativeSelectOption>)}
              <NativeSelectOption value="custom">Other…</NativeSelectOption>
            </NativeSelect>
            {choice === "custom" && (
              <Input className="mt-2 uppercase" aria-label="3-letter currency code" maxLength={3} value={custom} onChange={(e) => setCustom(e.target.value)} />
            )}
          </Field>
          <Field label="Price cache (hours)" htmlFor="s-ttl">
            <Input id="s-ttl" type="number" min={1} max={720} value={ttl} onChange={(e) => setTtl(e.target.value)} />
          </Field>
          <Field label="Theme" htmlFor="s-theme">
            <NativeSelect id="s-theme" className="w-full" value={theme} onChange={(e) => setChosenTheme(e.target.value as Settings["theme"])}>
              {THEMES.map((t) => <NativeSelectOption key={t} value={t} className="capitalize">{t}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <div className="sm:col-span-3"><Button type="submit">Save</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
