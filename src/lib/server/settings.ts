import { eq } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { settings, type Settings } from "@/db/schema";

export function getSettings(db: Db = getDb()): Settings {
  db.insert(settings).values({ id: 1, updatedAt: new Date().toISOString() }).onConflictDoNothing().run();
  return db.select().from(settings).where(eq(settings.id, 1)).get()!;
}
