import { json, readId, readJson, route } from "@/lib/server/http";
import { deleteTransaction, getTransaction, updateTransaction } from "@/lib/server/transactions";
import { transactionUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(async (_request, context) => json(getTransaction(await readId(context))));

export const PATCH = route(async (request, context) => {
  const id = await readId(context);
  return json(updateTransaction(id, transactionUpdateSchema.parse(await readJson(request))));
});

export const DELETE = route(async (_request, context) => {
  deleteTransaction(await readId(context));
  return json({ ok: true });
});
