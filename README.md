# Ledger — personal finance & portfolio tracker

Single user, local only. Data lives in `data/finance.db`.

## First run

```bash
npm install
npm run db:migrate
npm run seed
npm run dev        # http://127.0.0.1:3000
```

Optional: copy `.env.example` to `.env` to change the database path or price provider.
`npm run seed:demo` adds sample data to an empty database.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

## Behaviour worth knowing

- The server listens on `127.0.0.1` only and has no login. Do not expose it to a network.
- Changing the base currency relabels transactions; it does not convert past amounts.
- The day's portfolio snapshot is skipped while any holding lacks a price or FX rate.
- London (`.L`) prices are converted from pence to pounds; enter average cost in pounds.
