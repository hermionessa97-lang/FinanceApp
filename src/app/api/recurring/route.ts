import { json, readJson, route } from "@/lib/server/http";
import { createRule, recurringOverview } from "@/lib/server/recurring";
import { recurringCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(() => json(recurringOverview()));

export const POST = route(async (request) =>
  json(createRule(recurringCreateSchema.parse(await readJson(request))), 201),
);
