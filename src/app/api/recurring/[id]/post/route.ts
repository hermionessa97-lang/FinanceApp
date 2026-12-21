import { json, readId, readJson, route } from "@/lib/server/http";
import { postRule } from "@/lib/server/recurring";
import { recurringPostSchema } from "@/lib/validators";

export const POST = route(async (request, context) => {
  const id = await readId(context);
  return json(postRule(id, recurringPostSchema.parse(await readJson(request, true))), 201);
});
