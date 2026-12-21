import { toCsv } from "@/lib/csv";
import { todayLocal } from "@/lib/dates";
import { centsToNumber } from "@/lib/money";
import { route, searchParams } from "@/lib/server/http";
import { getSettings } from "@/lib/server/settings";
import { allTransactions } from "@/lib/server/transactions";
import { transactionFilterSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route((request) => {
  const rows = allTransactions(transactionFilterSchema.parse(searchParams(request)));
  const { baseCurrency } = getSettings();
  const csv = toCsv(
    ["Date", "Type", "Title", "Amount", "Currency", "Category", "Payment Method", "Notes", "Excluded From Spending", "Recurring"],
    rows.map((t) => [
      t.date,
      t.type,
      t.title,
      centsToNumber(t.amountCents).toFixed(2),
      baseCurrency,
      t.categoryName,
      t.paymentMethod,
      t.notes,
      t.excludeFromSpending ? "yes" : "no",
      t.recurringRuleId ? "yes" : "no",
    ]),
  );
  // The BOM makes Excel read the file as UTF-8.
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transactions-${todayLocal()}.csv"`,
    },
  });
});
