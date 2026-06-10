import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { Loader2, X, ImagePlus } from "lucide-react";
import { ConvexError } from "convex/values";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { toDateInputValue } from "@/lib/utils.ts";

type SupportingImage = {
  storageId: Id<"_storage">;
  url: string | null;
};

type PendingUpload = {
  tempId: string;
  file: File;
  preview: string;
};

export default function LpjFormDialog({
  open,
  onOpenChange,
  reportId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId?: Id<"lpjReports">;
}) {
  const report = useQuery(
    api.lpjReports.getById,
    reportId ? { id: reportId } : "skip",
  );
  const isEdit = !!reportId;
  const isLoading = isEdit && report === undefined;

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <LpjFormContent
        report={report ?? undefined}
        isEdit={isEdit}
        onClose={() => onOpenChange(false)}
      />
    </Dialog>
  );
}

function LpjFormContent({
  report,
  isEdit,
  onClose,
}: {
  report?: {
    _id: Id<"lpjReports">;
    taskId: Id<"tasks">;
    taskTitle: string;
    taskCode: string;
    eventDate: string;
    eventLocation?: string;
    description: string;
    budgetPlan: number;
    budgetActual: number;
    attendeeCount: number;
    supportingImages: SupportingImage[];
    status: string;
  };
  isEdit: boolean;
  onClose: () => void;
}) {
  const eligibleTasks = useQuery(api.lpjReports.listEligibleTasks, isEdit ? "skip" : {});
  const createLpj = useMutation(api.lpjReports.create);
  const updateLpj = useMutation(api.lpjReports.update);
  const submitLpj = useMutation(api.lpjReports.submit);
  const generateUploadUrl = useMutation(api.lpjReports.generateUploadUrl);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(report?.taskId ?? "");
  const [eventDate, setEventDate] = useState(toDateInputValue(report?.eventDate));
  const [eventLocation, setEventLocation] = useState(report?.eventLocation ?? "");
  const [description, setDescription] = useState(report?.description ?? "");
  const [budgetPlan, setBudgetPlan] = useState(String(report?.budgetPlan ?? ""));
  const [budgetActual, setBudgetActual] = useState(String(report?.budgetActual ?? ""));
  const [attendeeCount, setAttendeeCount] = useState(String(report?.attendeeCount ?? ""));
  const [existingImages, setExistingImages] = useState<SupportingImage[]>(
    report?.supportingImages ?? [],
  );
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-fill fields from selected task
  const selectedTask = eligibleTasks?.find((t) => t._id === selectedTaskId);

  const handleTaskSelect = (taskId: string) => {
    setSelectedTaskId(taskId);
    const task = eligibleTasks?.find((t) => t._id === taskId);
    if (task) {
      setBudgetPlan(String(task.budget));
      setBudgetActual(String(task.budgetRealization));
      setAttendeeCount(String(task.attendeeCount));
      setEventDate(toDateInputValue(task.deadline));
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newPending: PendingUpload[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) {
        toast.error(`"${file.name}" is not an image`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 10MB limit`);
        continue;
      }
      newPending.push({
        tempId: `${Date.now()}_${i}`,
        file,
        preview: URL.createObjectURL(file),
      });
    }
    setPendingUploads((prev) => [...prev, ...newPending]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePending = (tempId: string) => {
    setPendingUploads((prev) => {
      const item = prev.find((p) => p.tempId === tempId);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((p) => p.tempId !== tempId);
    });
  };

  const removeExisting = (storageId: Id<"_storage">) => {
    setExistingImages((prev) => prev.filter((p) => p.storageId !== storageId));
  };

  const uploadFiles = async (files: File[]): Promise<Id<"_storage">[]> => {
    const ids: Id<"_storage">[] = [];
    for (const file of files) {
      const uploadUrl = await generateUploadUrl();
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const json = (await result.json()) as { storageId: Id<"_storage"> };
      ids.push(json.storageId);
    }
    return ids;
  };

  const handleSave = async (action: "draft" | "submit") => {
    if (!isEdit && !selectedTaskId) {
      toast.error("Please select a task");
      return;
    }
    if (!eventDate) {
      toast.error("Event date is required");
      return;
    }
    if (!description.trim()) {
      toast.error("Description is required");
      return;
    }

    setSaving(true);
    try {
      // Upload new images
      let newImageIds: Id<"_storage">[] = [];
      if (pendingUploads.length > 0) {
        newImageIds = await uploadFiles(pendingUploads.map((p) => p.file));
      }
      const allImageIds = [
        ...existingImages.map((p) => p.storageId),
        ...newImageIds,
      ];

      if (isEdit && report) {
        await updateLpj({
          id: report._id,
          eventDate,
          eventLocation: eventLocation || undefined,
          description: description.trim(),
          budgetPlan: Number(budgetPlan) || 0,
          budgetActual: Number(budgetActual) || 0,
          attendeeCount: Number(attendeeCount) || 0,
          supportingImageIds: allImageIds,
        });
        if (action === "submit") {
          await submitLpj({ id: report._id });
          toast.success("LPJ report submitted for review");
        } else {
          toast.success("LPJ report updated");
        }
      } else {
        const newId = await createLpj({
          taskId: selectedTaskId as Id<"tasks">,
          eventDate,
          eventLocation: eventLocation || undefined,
          description: description.trim(),
          budgetPlan: Number(budgetPlan) || 0,
          budgetActual: Number(budgetActual) || 0,
          attendeeCount: Number(attendeeCount) || 0,
          supportingImageIds: allImageIds.length > 0 ? allImageIds : undefined,
          status: action === "submit" ? "submitted" : "draft",
        });
        toast.success(action === "submit" ? "LPJ report submitted" : "LPJ draft saved");
      }

      pendingUploads.forEach((p) => URL.revokeObjectURL(p.preview));
      onClose();
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to save LPJ report");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit LPJ Report" : "New LPJ Report"}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? `Editing LPJ for "${report?.taskTitle}"`
            : "Create an accountability report for a task"}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5 py-2">
        {/* Task selection (create mode) */}
        {!isEdit && (
          <div className="space-y-2">
            <Label>Task *</Label>
            {eligibleTasks === undefined ? (
              <Skeleton className="h-10 w-full" />
            ) : eligibleTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">All tasks already have LPJ reports</p>
            ) : (
              <Select value={selectedTaskId} onValueChange={handleTaskSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a task..." />
                </SelectTrigger>
                <SelectContent>
                  {eligibleTasks.map((task) => (
                    <SelectItem key={task._id} value={task._id}>
                      <span className="font-mono text-xs text-muted-foreground mr-2">{task.taskCode}</span>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {selectedTask && (
              <p className="text-xs text-muted-foreground">
                {selectedTask.division} | PIC: {selectedTask.picName} | Project: {selectedTask.projectName}
              </p>
            )}
          </div>
        )}

        {/* Event details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lpj-date">Event Date *</Label>
            <Input
              id="lpj-date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lpj-location">Event Location</Label>
            <Input
              id="lpj-location"
              value={eventLocation}
              onChange={(e) => setEventLocation(e.target.value)}
              placeholder="e.g. JCI Jakarta Office"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lpj-budget">Budget Plan (RAB)</Label>
            <Input
              id="lpj-budget"
              type="number"
              value={budgetPlan}
              onChange={(e) => setBudgetPlan(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lpj-actual">Actual Spending</Label>
            <Input
              id="lpj-actual"
              type="number"
              value={budgetActual}
              onChange={(e) => setBudgetActual(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lpj-attendees">Attendees</Label>
            <Input
              id="lpj-attendees"
              type="number"
              value={attendeeCount}
              onChange={(e) => setAttendeeCount(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="lpj-desc">Description / Narrative *</Label>
          <Textarea
            id="lpj-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened during the event, key outcomes, lessons learned..."
            rows={4}
          />
        </div>

        {/* Supporting images */}
        <div className="space-y-3">
          <Label>
            Supporting Evidence{" "}
            <span className="text-muted-foreground font-normal">
              ({existingImages.length + pendingUploads.length} file{existingImages.length + pendingUploads.length !== 1 ? "s" : ""})
            </span>
          </Label>

          {(existingImages.length + pendingUploads.length) > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {existingImages.map((img, idx) => (
                <div
                  key={img.storageId}
                  className="relative group aspect-square rounded-lg overflow-hidden border border-border/50 bg-muted/30"
                >
                  {img.url ? (
                    <img src={img.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">Loading...</div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeExisting(img.storageId)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {pendingUploads.map((upload, idx) => (
                <div
                  key={upload.tempId}
                  className="relative group aspect-square rounded-lg overflow-hidden border-2 border-dashed border-primary/30 bg-primary/5"
                >
                  <img src={upload.preview} alt={`New ${idx + 1}`} className="w-full h-full object-cover opacity-80" />
                  <button
                    type="button"
                    onClick={() => removePending(upload.tempId)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            className="w-full gap-2 border-dashed border-2"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="w-4 h-4" />
            Add Photos / Evidence
          </Button>
          <p className="text-[11px] text-muted-foreground">
            Upload photos of the event, receipts, or other supporting documents. Max 10MB per image.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          variant="secondary"
          onClick={() => handleSave("draft")}
          disabled={saving}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
          Save Draft
        </Button>
        <Button
          onClick={() => handleSave("submit")}
          disabled={saving}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
          Submit for Review
        </Button>
      </div>
    </DialogContent>
  );
}
