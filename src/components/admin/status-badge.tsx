import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/types";

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const published = status === "published";

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-mono text-xs capitalize",
        published
          ? "border-success/40 bg-success/10 text-success"
          : "border-warning/40 bg-warning/10 text-warning",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          published ? "bg-success" : "bg-warning",
        )}
        aria-hidden="true"
      />
      {status}
    </Badge>
  );
}
