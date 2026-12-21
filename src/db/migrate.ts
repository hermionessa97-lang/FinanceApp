import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { getDb } from "./index";

const db = getDb();
migrate(db, { migrationsFolder: "./drizzle" });
db.$client.close();
console.log("Migrations applied.");
