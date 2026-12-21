import { json, route } from "@/lib/server/http";
import { getSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export const GET = route(() => json({ settings: getSettings() }));
