import { json, readJson, route, searchParams } from "@/lib/server/http";
import { createTransaction, listTransactions } from "@/lib/server/transactions";
import { transactionCreateSchema, transactionFilterSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route((request) =>
  json(listTransactions(transactionFilterSchema.parse(searchParams(request)))),
);

export const POST = route(async (request) =>
  json(createTransaction(transactionCreateSchema.parse(await readJson(request))), 201),
);
