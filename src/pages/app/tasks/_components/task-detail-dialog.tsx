import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { StatusBadge, PriorityBadge, formatDate, formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { MessageSquare, Activity, Info } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import TaskComments from "./task-comments.tsx";
import TaskActivityLog from "./task-activity-log.tsx";

export default function TaskDetailDialog({
  open,
  onOpenChange,
  task,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Doc<"tasks">;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
              {task.taskCode}
            </span>
            <StatusBadge status={task.status} type="task" />
            <PriorityBadge priority={task.priority} />
          </div>
          <DialogTitle className="text-lg">{task.title}</DialogTitle>
          <DialogDescription>
            {task.division} · PIC: {task.picName}
            {task.projectName ? ` · Project: ${task.projectName}` : ""}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="info" className="mt-2">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="info" className="gap-1.5 text-xs">
              <Info className="w-3.5 h-3.5" />
              Details
            </TabsTrigger>
            <TabsTrigger value="comments" className="gap-1.5 text-xs">
              <MessageSquare className="w-3.5 h-3.5" />
              Comments
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-1.5 text-xs">
              <Activity className="w-3.5 h-3.5" />
              Activity
            </TabsTrigger>
          </TabsList>

          {/* Details tab */}
          <TabsContent value="info" className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <DetailField label="Deadline" value={formatDate(task.deadline)} />
              <DetailField label="Budget" value={task.budget > 0 ? formatCurrency(task.budget) : "—"} />
              <DetailField label="Realization" value={task.budgetRealization > 0 ? formatCurrency(task.budgetRealization) : "—"} />
              <DetailField label="Attendees" value={task.attendeeCount ? String(task.attendeeCount) : "—"} />
              <DetailField label="LPJ Submitted" value={task.lpjSubmitted ? "Yes" : "No"} />
              {task.lpjSubmittedDate && (
                <DetailField label="LPJ Date" value={formatDate(task.lpjSubmittedDate)} />
              )}
            </div>
            {task.note && (
              <div className="pt-2">
                <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
                <p className="text-sm text-foreground whitespace-pre-wrap bg-muted/40 rounded-lg p-3">
                  {task.note}
                </p>
              </div>
            )}
          </TabsContent>

          {/* Comments tab */}
          <TabsContent value="comments" className="mt-4">
            <TaskComments taskId={task._id} />
          </TabsContent>

          {/* Activity tab */}
          <TabsContent value="activity" className="mt-4">
            <TaskActivityLog taskId={task._id} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-muted/40">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-foreground mt-0.5">{value}</p>
    </div>
  );
}
