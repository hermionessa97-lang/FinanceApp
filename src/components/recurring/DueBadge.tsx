import { Badge } from "@/components/ui/badge";
import type { DueStatus } from "@/lib/recurring";

const LABELS: Record<DueStatus, string> = {
  overdue: "Overdue",
  due_today: "Due today",
  due_soon: "Due soon",
  upcoming: "Upcoming",
  later: "Later",
};

export function DueBadge({ status }: { status: DueStatus }) {
  return (
    <Badge variant={status === "overdue" ? "destructive" : status === "due_today" ? "default" : "outline"}>
      {LABELS[status]}
    </Badge>
  );
}
