import { json, readJson, route } from "@/lib/server/http";
import { settingsOverview, updateSettings } from "@/lib/server/settings";
import { settingsUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(() => json(settingsOverview()));

export const PATCH = route(async (request) => {
  updateSettings(settingsUpdateSchema.parse(await readJson(request)));
  return json(settingsOverview());
});
