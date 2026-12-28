import { TransactionsView } from "@/components/transactions/TransactionsView";
import { isValidMonth } from "@/lib/dates";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  const valid = typeof month === "string" && isValidMonth(month) ? month : undefined;
  return <TransactionsView key={valid} view="expense" month={valid} />;
}
