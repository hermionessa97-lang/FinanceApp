import { addDays, addMonthsClamped, currentMonth, parts, shiftMonth, todayLocal } from "@/lib/dates";
import { getDb } from "./index";
import { categories, holdings, recurringRules, transactions } from "./schema";
import { seedDefaults } from "./seed-core";

// Sample data for trying the app out. Refuses to mix into real records.
const db = getDb();
seedDefaults(db);

if (db.select().from(transactions).limit(1).all().length || db.select().from(holdings).limit(1).all().length) {
  console.log("Database already has transactions or holdings; demo data not added.");
} else {
  const byName = new Map(db.select().from(categories).all().map((c) => [c.name, c]));
  const now = new Date().toISOString();
  const today = todayLocal();

  const sample: [string, string, number, number][] = [
    ["Salary / Wages", "Monthly salary", 420000, 1],
    ["Housing", "Rent", 145000, 2],
    ["Groceries", "Supermarket", 23650, 6],
    ["Groceries", "Farmers market", 4820, 13],
    ["Dining & Coffee", "Dinner out", 6400, 9],
    ["Transportation", "Transit pass", 8900, 3],
    ["Utilities & Bills", "Electricity", 7235, 15],
    ["Entertainment & Leisure", "Cinema", 2800, 18],
  ];

  db.transaction((tx) => {
    for (let back = 5; back >= 0; back--) {
      const month = shiftMonth(currentMonth(), -back);
      for (const [category, title, cents, day] of sample) {
        const date = `${month}-${String(day).padStart(2, "0")}`;
        if (date > today) continue;
        const c = byName.get(category)!;
        const wobble = category === "Housing" || c.type === "income" ? 0 : ((back * 37 + day * 11) % 21) - 10;
        tx.insert(transactions)
          .values({ type: c.type, title, amountCents: Math.round(cents * (1 + wobble / 100)), date, categoryId: c.id, createdAt: now, updatedAt: now })
          .run();
      }
    }

    const rules = [
      ["Housing", "Rent", 145000, "monthly", addMonthsClamped(today, 1, 2)],
      ["Subscriptions & Digital", "Streaming", 1599, "monthly", addDays(today, 3)],
      ["Subscriptions & Digital", "Cloud storage", 9999, "yearly", addDays(today, 20)],
      ["Health & Wellness", "Gym", 3900, "monthly", addDays(today, -2)],
      ["Salary / Wages", "Monthly salary", 420000, "monthly", addMonthsClamped(today, 1, 1)],
    ] as const;
    for (const [category, name, amountCents, frequency, nextDueDate] of rules) {
      const c = byName.get(category)!;
      tx.insert(recurringRules)
        .values({ type: c.type, name, amountCents, categoryId: c.id, frequency, nextDueDate, anchorDay: parts(nextDueDate).day, createdAt: now })
        .run();
    }

    for (const [symbol, shares, avgCostScaled, currency] of [
      ["AAPL", 12, 1_850_000, "USD"],
      ["VOO", 8, 4_300_000, "USD"],
      ["MC.PA", 2, 6_500_000, "EUR"],
    ] as const) {
      tx.insert(holdings).values({ symbol, shares, avgCostScaled, currency, createdAt: now, updatedAt: now }).run();
    }
  });
  console.log("Demo data added. Open the Portfolio page to fetch prices.");
}
db.$client.close();
