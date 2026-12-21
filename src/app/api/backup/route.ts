import { todayLocal } from "@/lib/dates";
import { createBackup } from "@/lib/server/backup";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(
  () =>
    new Response(JSON.stringify(createBackup(), null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="finance-backup-${todayLocal()}.json"`,
      },
    }),
);
