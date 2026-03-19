import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { formatDistanceToNow } from "date-fns";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";
import { MessageSquare, Pencil, Plus } from "lucide-react";

const ACTION_CONFIG: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  created: { icon: Plus, color: "text-emerald-500", label: "Created" },
  updated: { icon: Pencil, color: "text-blue-500", label: "Updated" },
  comment: { icon: MessageSquare, color: "text-violet-500", label: "Commented" },
};

export default function TaskActivityLog({ taskId }: { taskId: Id<"tasks"> }) {
  const logs = useQuery(api.activityLogs.listByTask, { taskId });

  if (logs === undefined) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No activity recorded yet.
      </p>
    );
  }

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-[11px] top-3 bottom-3 w-px bg-border" />

      <div className="space-y-4">
        {logs.map((log) => {
          const config = ACTION_CONFIG[log.action] ?? ACTION_CONFIG.updated;
          const Icon = config.icon;

          return (
            <div key={log._id} className="flex items-start gap-3 relative">
              {/* Timeline dot */}
              <div
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10",
                  "bg-background border-2 border-border",
                )}
              >
                <Icon className={cn("w-3 h-3", config.color)} />
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">
                    {log.actorName}
                  </span>
                  <span className={cn("text-xs font-medium", config.color)}>
                    {config.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                  </span>
                </div>
                {log.detail && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {log.detail}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
