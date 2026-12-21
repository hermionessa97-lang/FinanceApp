import { loadPortfolio } from "@/lib/market-data/service";
import { json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(() => json(loadPortfolio()));
