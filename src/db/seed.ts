import { getDb } from "./index";
import { seedDefaults } from "./seed-core";
import { categories, settings } from "./schema";

const db = getDb();
seedDefaults(db);
console.log(
  `Seed done: ${db.select().from(settings).all().length} settings row, ` +
    `${db.select().from(categories).all().length} categories.`,
);
db.$client.close();
