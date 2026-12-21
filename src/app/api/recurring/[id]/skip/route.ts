import { json, readId, readJson, route } from "@/lib/server/http";
import { skipRule } from "@/lib/server/recurring";
import { recurringSkipSchema } from "@/lib/validators";

export const POST = route(async (request, context) => {
  const id = await readId(context);
  const { expectedDueDate } = recurringSkipSchema.parse(await readJson(request, true));
  return json(skipRule(id, expectedDueDate));
});
