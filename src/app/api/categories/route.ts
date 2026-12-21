import { createCategory, listCategories } from "@/lib/server/categories";
import { json, readJson, route, searchParams } from "@/lib/server/http";
import { categoryCreateSchema, FLOW_TYPES } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route((request) => {
  const params = searchParams(request);
  const type = FLOW_TYPES.find((t) => t === params.type);
  return json(listCategories({ includeArchived: params.includeArchived === "true", type }));
});

export const POST = route(async (request) =>
  json(createCategory(categoryCreateSchema.parse(await readJson(request))), 201),
);
