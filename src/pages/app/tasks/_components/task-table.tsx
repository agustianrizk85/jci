import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { Button } from "@/components/ui/button.tsx";
import { StatusBadge, PriorityBadge, formatDate, formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { Pencil, Trash2, Eye, CalendarPlus } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { useState } from "react";
import TaskFormDialog from "./task-form-dialog.tsx";
import TaskDetailDialog from "./task-detail-dialog.tsx";
import { taskToCalendarUrl } from "@/pages/app/_components/google-calendar.ts";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";

export default function TaskTable({
  tasks,
  memberNames,
  projectNames,
  divisions,
}: {
  tasks: Doc<"tasks">[];
  memberNames: string[];
  projectNames: string[];
  divisions: string[];
}) {
  const removeTask = useMutation(api.tasks.remove);
  const [editTask, setEditTask] = useState<Doc<"tasks"> | null>(null);
  const [detailTask, setDetailTask] = useState<Doc<"tasks"> | null>(null);

  const handleDelete = async (task: Doc<"tasks">) => {
    try {
      await removeTask({ taskId: task._id });
      toast.success(`"${task.title}" deleted`);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete task");
      }
    }
  };

  return (
    <>
      <div className="border rounded-xl overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold w-20">Code</TableHead>
                <TableHead className="font-semibold">Title</TableHead>
                <TableHead className="font-semibold">PIC</TableHead>
                <TableHead className="font-semibold">Priority</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold text-center">Points</TableHead>
                <TableHead className="font-semibold">Deadline</TableHead>
                <TableHead className="font-semibold text-right">Budget</TableHead>
                <TableHead className="font-semibold text-right">Realized</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task._id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {task.taskCode}
                  </TableCell>
                  <TableCell className="font-medium max-w-[180px] truncate">
                    {task.title}
                  </TableCell>
                  <TableCell>{task.picName}</TableCell>
                  <TableCell>
                    <PriorityBadge priority={task.priority} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={task.status} type="task" />
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                      {task.points ?? 1}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{formatDate(task.deadline)}</TableCell>
                  <TableCell className="text-right text-sm font-mono">
                    {task.budget > 0 ? formatCurrency(task.budget) : "-"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-mono">
                    {task.budgetRealization > 0 ? formatCurrency(task.budgetRealization) : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <a href={taskToCalendarUrl(task)} target="_blank" rel="noopener noreferrer" title="Add to Google Calendar">
                        <Button size="icon-sm" variant="ghost">
                          <CalendarPlus className="w-3.5 h-3.5 text-primary" />
                        </Button>
                      </a>
                      <Button size="icon-sm" variant="ghost" onClick={() => setDetailTask(task)} title="View details">
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => setEditTask(task)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => handleDelete(task)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {editTask && (
        <TaskFormDialog
          open={!!editTask}
          onOpenChange={(open) => { if (!open) setEditTask(null); }}
          task={editTask}
          memberNames={memberNames}
          projectNames={projectNames}
          divisions={divisions}
        />
      )}

      {detailTask && (
        <TaskDetailDialog
          open={!!detailTask}
          onOpenChange={(open) => { if (!open) setDetailTask(null); }}
          task={detailTask}
        />
      )}
    </>
  );
}
