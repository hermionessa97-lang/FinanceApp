import { currentMonth } from "@/lib/dates";
import { dashboard } from "@/lib/server/dashboard";
import { json, route, searchParams } from "@/lib/server/http";
import { monthSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route((request) => {
  const { month } = searchParams(request);
  return json(dashboard(month ? monthSchema.parse(month) : currentMonth()));
});
