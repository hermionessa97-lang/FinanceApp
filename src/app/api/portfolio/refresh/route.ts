import { loadPortfolio, refreshPortfolioPrices } from "@/lib/market-data/service";
import { json, route, searchParams } from "@/lib/server/http";

export const POST = route(async (request) => {
  const result = await refreshPortfolioPrices({ force: searchParams(request).force === "true" });
  return json({ ...result, portfolio: loadPortfolio() });
});
