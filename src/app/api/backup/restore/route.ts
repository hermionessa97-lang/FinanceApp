import { restoreBackup } from "@/lib/server/backup";
import { json, readJson, route } from "@/lib/server/http";

export const POST = route(async (request) => json(restoreBackup(await readJson(request))));
