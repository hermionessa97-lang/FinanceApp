# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Ledger: a single-user, local-only personal finance and portfolio tracker. Next.js App Router, SQLite (better-sqlite3 + Drizzle), Tailwind 4 and shadcn/Radix components. Node 22 or later.

## Commands

Run these from the repository root: the database path and the `./drizzle` migrations folder are relative to the working directory.

```bash
npm run dev                                  # http://127.0.0.1:3000
npm run build
npm test                                     # vitest, src/tests/**/*.test.ts
npx vitest run src/tests/money.test.ts       # one file
npx vitest run -t "handles leap days"        # one test by name
npm run typecheck                            # there is no lint script

npm run db:generate                          # write a migration after editing src/db/schema.ts
npm run db:migrate                           # apply migrations (not applied on app start)
npm run seed                                 # default settings and categories, safe to rerun
npm run seed:demo                            # sample data, for an empty database
```

The database is `data/finance.db` unless `DATABASE_URL` says otherwise. `.env.example` lists the other variables (price provider, price cache TTL).

## Architecture

### Request path

The UI is client components, which read and write only through the JSON API. `/transactions`, `/income`, `/expenses` and `/cash-flow` all render `TransactionsView`; the last three are thin server pages that pass on `?month=`.

`page` → `useApi` / `api` (`src/lib/client.ts`) → `src/app/api/**/route.ts` → `src/lib/server/*` → Drizzle

- Route handlers stay thin: wrap them in `route()`, read input with `readJson` / `readId` / `searchParams` (`src/lib/server/http.ts`), parse it with a zod schema from `src/lib/validators.ts`, and call a `src/lib/server` function. `route()` turns `HttpError`, `ZodError` and unique-constraint errors into the shared `{ error, details? }` shape.
- Server functions take an optional `db: Db = getDb()` last, so tests can pass `openDb(":memory:")` and run `migrate()` on it.
- Every successful non-GET `api()` call fires a window event that makes all mounted `useApi` hooks refetch. There is no other client cache or store, so writes must go through `api()`.
- Response types shared with the browser live in `src/lib/api-types.ts`.
- `src/lib/*.ts` outside `server/` holds pure logic (money, dates, recurrence, valuation) and is where most tests point.

### Data conventions

- Money is integer cents (`*Cents`). Per-share prices are integers scaled by `PRICE_SCALE` = 10,000 (`*Scaled`). Shares and FX rates are reals. Convert and round with the helpers in `src/lib/money.ts`.
- Calendar dates are `"YYYY-MM-DD"` strings; use `src/lib/dates.ts` (UTC arithmetic, only "today" reads the local clock).
- Expenses flagged `excludeFromSpending` are left out of expense totals and the category breakdown.
- A recurring rule keeps `anchorDay` so a bill on the 31st returns to the 31st after a short month. Posting and skipping run in `immediate` transactions and compare `expectedDueDate`, so one cycle is not posted twice.
- Changing the base currency relabels transactions; it does not convert past amounts.

### Schema changes

Besides generating and applying a migration, update `backupSchema` and the table lists in `src/lib/server/backup.ts`. Restore replaces every table, and zod drops keys it does not declare, so a column missing there is lost on restore without an error.

### Market data

`src/lib/market-data/`: providers (`yahoo`, `twelvedata`) implement `MarketDataProvider`, chosen by `MARKET_DATA_PROVIDER`. In `service.ts`, `loadPortfolio` values holdings from stored data only, while `refreshPortfolioPrices` calls the provider.

- A failed fetch keeps the last good price and records `lastError`.
- An unknown FX rate is `null`, never 1.
- The daily snapshot is skipped while any held position lacks a price or FX rate.
- London (`.L`) prices are converted from pence to pounds, so average cost is entered in pounds.

### Local-only security

There is no login. The server binds to `127.0.0.1`, and `src/proxy.ts` (Next's replacement for middleware) rejects non-local `Host` headers and cross-origin writes. Keep both when changing how the app is served.
