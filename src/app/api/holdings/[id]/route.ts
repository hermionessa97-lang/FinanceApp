import { deleteHolding, updateHolding } from "@/lib/server/holdings";
import { json, readId, readJson, route } from "@/lib/server/http";
import { holdingUpdateSchema } from "@/lib/validators";

export const PATCH = route(async (request, context) => {
  const id = await readId(context);
  return json(updateHolding(id, holdingUpdateSchema.parse(await readJson(request))));
});

export const DELETE = route(async (_request, context) => {
  deleteHolding(await readId(context));
  return json({ ok: true });
});
