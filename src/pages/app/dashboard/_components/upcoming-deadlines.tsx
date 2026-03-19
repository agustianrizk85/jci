import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { StatusBadge, PriorityBadge, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { CalendarClock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useNavigate } from "react-router-dom";

type UpcomingTask = {
  _id: string;
  taskCode: string;
  title: string;
  deadline: string;
  status: string;
  priority: string;
  picName: string;
  division: string;
};

export default function UpcomingDeadlines({ tasks }: { tasks: UpcomingTask[] }) {
  const navigate = useNavigate();

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-500" />
            Upcoming Deadlines
          </CardTitle>
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => navigate("/app/tasks")}>
            View all <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No upcoming deadlines</p>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-muted-foreground">{task.taskCode}</span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-muted-foreground">{task.picName}</span>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] text-muted-foreground">{task.division}</span>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      {formatDate(task.deadline)}
                    </span>
                  </div>
                </div>
                <StatusBadge status={task.status} type="task" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
