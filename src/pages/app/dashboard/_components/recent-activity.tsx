import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { StatusBadge, PriorityBadge } from "@/pages/app/_components/status-badges.tsx";
import { Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type RecentTask = {
  _id: string;
  taskCode: string;
  title: string;
  status: string;
  priority: string;
  picName: string;
  division: string;
  createdAt: string;
};

export default function RecentActivity({ tasks }: { tasks: RecentTask[] }) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No recent activity</p>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/40"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono text-muted-foreground">{task.taskCode}</span>
                    <StatusBadge status={task.status} type="task" />
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{task.picName}</span>
                    <span>·</span>
                    <span>{task.division}</span>
                    <span>·</span>
                    <span>{formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
