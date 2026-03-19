import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type ProjectStatus = "planned" | "in_progress" | "completed" | "cancelled";

export default function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  memberNames,
  divisions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Doc<"projects">;
  memberNames: string[];
  divisions: string[];
}) {
  const createProject = useMutation(api.projects.create);
  const updateProject = useMutation(api.projects.update);
  const isEdit = !!project;

  const [name, setName] = useState(project?.name ?? "");
  const [ownerName, setOwnerName] = useState(project?.ownerName ?? "");
  const [division, setDivision] = useState(project?.division ?? (divisions[0] ?? ""));
  const [startDate, setStartDate] = useState(project?.startDate?.split("T")[0] ?? "");
  const [endDate, setEndDate] = useState(project?.endDate?.split("T")[0] ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "planned");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !ownerName.trim() || !startDate || !endDate) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await updateProject({
          projectId: project._id,
          name: name.trim(),
          ownerName: ownerName.trim(),
          division,
          startDate: `${startDate}T00:00:00.000Z`,
          endDate: `${endDate}T00:00:00.000Z`,
          status,
        });
        toast.success("Project updated");
      } else {
        await createProject({
          name: name.trim(),
          ownerName: ownerName.trim(),
          division,
          startDate: `${startDate}T00:00:00.000Z`,
          endDate: `${endDate}T00:00:00.000Z`,
          status,
        });
        toast.success("Project created");
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to save project");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Project" : "New Project"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `Editing "${project.name}"` : "Create a new project for the 2026 term"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="proj-name">Project Name *</Label>
            <Input id="proj-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Leadership Training" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Owner (PIC) *</Label>
              <Select value={ownerName} onValueChange={setOwnerName}>
                <SelectTrigger><SelectValue placeholder="Select owner" /></SelectTrigger>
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
                <SelectTrigger><SelectValue placeholder="Select division" /></SelectTrigger>
                <SelectContent>
                  {divisions.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="proj-start">Start Date *</Label>
              <Input id="proj-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proj-end">End Date *</Label>
              <Input id="proj-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Project"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
