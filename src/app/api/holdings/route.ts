import { createHolding, listHoldings } from "@/lib/server/holdings";
import { json, readJson, route } from "@/lib/server/http";
import { holdingCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(() => json(listHoldings()));

export const POST = route(async (request) =>
  json(await createHolding(holdingCreateSchema.parse(await readJson(request))), 201),
);
