import { json, readId, readJson, route } from "@/lib/server/http";
import { deleteRule, updateRule } from "@/lib/server/recurring";
import { recurringUpdateSchema } from "@/lib/validators";

export const PATCH = route(async (request, context) => {
  const id = await readId(context);
  return json(updateRule(id, recurringUpdateSchema.parse(await readJson(request))));
});

export const DELETE = route(async (_request, context) => {
  deleteRule(await readId(context));
  return json({ ok: true });
});
