import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

export function openDb(file = process.env.DATABASE_URL || "./data/finance.db"): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(/*turbopackIgnore: true*/ file)), { recursive: true });
  const client = new Database(file);
  client.pragma("journal_mode = WAL");
  client.pragma("foreign_keys = ON");
  client.pragma("busy_timeout = 5000");
  return drizzle(client, { schema });
}

// Reused across hot reloads so dev mode does not pile up connections.
const globalForDb = globalThis as unknown as { financeDb?: Db };

export function getDb(): Db {
  globalForDb.financeDb ??= openDb();
  return globalForDb.financeDb;
}
