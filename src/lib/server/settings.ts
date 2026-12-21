import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb, type Db } from "@/db";
import { fxRates, settings, type Settings } from "@/db/schema";
import type { SettingsData } from "@/lib/api-types";
import { providerName } from "@/lib/market-data";
import type { settingsUpdateSchema } from "@/lib/validators";

export function getSettings(db: Db = getDb()): Settings {
  db.insert(settings).values({ id: 1, updatedAt: new Date().toISOString() }).onConflictDoNothing().run();
  return db.select().from(settings).where(eq(settings.id, 1)).get()!;
}

export function settingsOverview(db: Db = getDb()): SettingsData {
  const name = providerName();
  return {
    settings: getSettings(db),
    // The key itself never leaves the server.
    provider: {
      name,
      apiKeyRequired: name === "twelvedata",
      apiKeyConfigured: Boolean(process.env.TWELVE_DATA_API_KEY),
    },
    fxRates: db.select().from(fxRates).orderBy(asc(fxRates.pair)).all(),
  };
}

export function updateSettings(input: z.output<typeof settingsUpdateSchema>, db: Db = getDb()): void {
  const { fxRates: rates, ...fields } = input;
  const now = new Date().toISOString();
  getSettings(db);
  db.transaction((tx) => {
    tx.update(settings).set({ ...fields, updatedAt: now }).where(eq(settings.id, 1)).run();
    for (const { pair, rate } of rates ?? []) {
      if (rate === null) {
        tx.delete(fxRates).where(eq(fxRates.pair, pair)).run();
        continue;
      }
      const row = { rate, isManual: true, fetchedAt: now };
      tx.insert(fxRates).values({ pair, ...row }).onConflictDoUpdate({ target: fxRates.pair, set: row }).run();
    }
  });
}
