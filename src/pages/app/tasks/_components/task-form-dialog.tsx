import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";

type TaskStatus = "pending" | "in_progress" | "complete" | "cancelled";
type TaskPriority = "high" | "medium" | "low";

function generateTaskCode(): string {
  return Math.random().toString(36).substring(2, 10);
}

export default function TaskFormDialog({
  open,
  onOpenChange,
  task,
  memberNames,
  projectNames,
  divisions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Doc<"tasks">;
  memberNames: string[];
  projectNames: string[];
  divisions: string[];
}) {
  const createTask = useMutation(api.tasks.create);
  const updateTask = useMutation(api.tasks.update);
  const isEdit = !!task;

  const [title, setTitle] = useState(task?.title ?? "");
  const [projectName, setProjectName] = useState(task?.projectName ?? "none");
  const [division, setDivision] = useState(task?.division ?? (divisions[0] ?? ""));
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "pending");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [deadline, setDeadline] = useState(task?.deadline?.split("T")[0] ?? "");
  const [picName, setPicName] = useState(task?.picName ?? "");
  const [budget, setBudget] = useState(String(task?.budget ?? 0));
  const [budgetRealization, setBudgetRealization] = useState(String(task?.budgetRealization ?? 0));
  const [note, setNote] = useState(task?.note ?? "");
  const [attendeeCount, setAttendeeCount] = useState(String(task?.attendeeCount ?? ""));
  const [lpjSubmitted, setLpjSubmitted] = useState(task?.lpjSubmitted ?? false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !picName || !deadline) {
      toast.error("Please fill in title, PIC, and deadline");
      return;
    }

    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        projectName: projectName === "none" ? undefined : projectName,
        division,
        status,
        priority,
        deadline: `${deadline}T00:00:00.000Z`,
        picName,
        budget: Number(budget) || 0,
        budgetRealization: Number(budgetRealization) || 0,
        note: note.trim() || undefined,
        attendeeCount: attendeeCount ? Number(attendeeCount) : undefined,
        lpjSubmitted,
        lpjSubmittedDate: lpjSubmitted ? new Date().toISOString() : undefined,
      };

      if (isEdit) {
        await updateTask({ taskId: task._id, ...data });
        toast.success("Task updated");
      } else {
        await createTask({ taskCode: generateTaskCode(), ...data });
        toast.success("Task created");
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to save task");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Task" : "New Task"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `Editing "${task.title}"` : "Create a new task"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="task-title">Title *</Label>
            <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Prepare event materials" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>PIC *</Label>
              <Select value={picName} onValueChange={setPicName}>
                <SelectTrigger><SelectValue placeholder="Select PIC" /></SelectTrigger>
                <SelectContent>
                  {memberNames.map((n) => (
                    <SelectItem key={n} value={n}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Division *</Label>
              <Select value={division} onValueChange={setDivision}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {divisions.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Project (optional)</Label>
            <Select value={projectName} onValueChange={setProjectName}>
              <SelectTrigger><SelectValue placeholder="No project" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No project</SelectItem>
                {projectNames.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="complete">Complete</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-deadline">Deadline *</Label>
              <Input id="task-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="task-budget">Budget (IDR)</Label>
              <Input id="task-budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-realization">Budget Realization (IDR)</Label>
              <Input id="task-realization" type="number" value={budgetRealization} onChange={(e) => setBudgetRealization(e.target.value)} placeholder="0" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-attendees">Attendee Count</Label>
            <Input id="task-attendees" type="number" value={attendeeCount} onChange={(e) => setAttendeeCount(e.target.value)} placeholder="e.g. 25" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-note">Notes</Label>
            <Textarea id="task-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Additional details..." rows={3} />
          </div>

          <div className="flex items-center gap-3">
            <Switch id="task-lpj" checked={lpjSubmitted} onCheckedChange={setLpjSubmitted} />
            <Label htmlFor="task-lpj">LPJ Submitted</Label>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Task"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
