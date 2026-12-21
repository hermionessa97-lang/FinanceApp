import { deleteCategory, updateCategory } from "@/lib/server/categories";
import { json, readId, readJson, route } from "@/lib/server/http";
import { categoryUpdateSchema } from "@/lib/validators";

export const PATCH = route(async (request, context) => {
  const id = await readId(context);
  return json(updateCategory(id, categoryUpdateSchema.parse(await readJson(request))));
});

export const DELETE = route(async (_request, context) => {
  deleteCategory(await readId(context));
  return json({ ok: true });
});
