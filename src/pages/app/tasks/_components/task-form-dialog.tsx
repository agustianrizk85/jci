import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Link2, AlertCircle } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";
import { toDateInputValue, getDefaultPoints } from "@/lib/utils.ts";

type TaskStatus = "pending" | "in_progress" | "complete" | "cancelled";
type TaskPriority = "high" | "medium" | "low";

const ROLE_OPTIONS = ["EVP", "VP", "PD", "Member"] as const;
type AssigneeRole = (typeof ROLE_OPTIONS)[number];

type Assignee = { userName: string; role: AssigneeRole };
type Contact = {
  _id?: string;
  instansi: string;
  picName: string;
  contact: string;
  keterangan: string;
};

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
  const replaceAssignees = useMutation(api.taskAssignees.replaceAll);
  const createContact = useMutation(api.taskContacts.create);
  const updateContact = useMutation(api.taskContacts.update);
  const removeContact = useMutation(api.taskContacts.remove);
  const isEdit = !!task;

  // Server-loaded existing data (only when editing)
  const existingContacts = useQuery(
    api.taskContacts.listByTask,
    isEdit ? { taskId: task!._id } : "skip",
  ) as Contact[] | undefined;
  const existingAssignees = useQuery(
    api.taskAssignees.listByTask,
    isEdit ? { taskId: task!._id } : "skip",
  ) as { userName: string; role: AssigneeRole }[] | undefined;

  const [title, setTitle] = useState(task?.title ?? "");
  const [projectName, setProjectName] = useState(task?.projectName ?? "none");
  const initialDivision = task?.division ?? (divisions[0] ?? "");
  const [division, setDivision] = useState(initialDivision);
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "pending");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [deadline, setDeadline] = useState(toDateInputValue(task?.deadline));
  const [picName, setPicName] = useState(task?.picName ?? "");
  const [budget, setBudget] = useState(String(task?.budget ?? 0));
  const [budgetRealization, setBudgetRealization] = useState(String(task?.budgetRealization ?? 0));
  const [note, setNote] = useState(task?.note ?? "");
  const [googleDriveLink, setGoogleDriveLink] = useState(task?.googleDriveLink ?? "");
  const [lpjLink, setLpjLink] = useState(task?.lpjLink ?? "");
  const [financeLink, setFinanceLink] = useState(task?.financeLink ?? "");
  const [attendeeCount, setAttendeeCount] = useState(String(task?.attendeeCount ?? ""));
  const [lpjSubmitted, setLpjSubmitted] = useState(task?.lpjSubmitted ?? false);
  const [points, setPoints] = useState<number>(
    task?.points ?? getDefaultPoints(initialDivision),
  );
  const [pointsManuallySet, setPointsManuallySet] = useState(!!task);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsTouched, setContactsTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  // Hydrate existing assignees / contacts when editing
  useEffect(() => {
    if (existingAssignees) {
      setAssignees(
        existingAssignees.map((a) => ({
          userName: a.userName,
          role: (ROLE_OPTIONS as readonly string[]).includes(a.role)
            ? (a.role as AssigneeRole)
            : "Member",
        })),
      );
    }
  }, [existingAssignees]);

  useEffect(() => {
    if (existingContacts && !contactsTouched) {
      setContacts(
        existingContacts.map((c) => ({
          _id: c._id,
          instansi: c.instansi ?? "",
          picName: c.picName ?? "",
          contact: c.contact ?? "",
          keterangan: c.keterangan ?? "",
        })),
      );
    }
  }, [existingContacts, contactsTouched]);

  const handleDivisionChange = (value: string) => {
    setDivision(value);
    if (!pointsManuallySet) {
      setPoints(getDefaultPoints(value));
    }
  };

  const handlePointsChange = (value: string) => {
    const n = Number.parseInt(value, 10);
    setPoints(Number.isFinite(n) && n >= 0 ? n : 0);
    setPointsManuallySet(true);
  };

  const isCompletingNow = status === "complete";
  const wasComplete = task?.status === "complete";
  // Completion paperwork is mandatory whenever the form is being saved
  // with status=complete (covers both the initial transition AND subsequent
  // edits — the backend rejects either way without these links).
  const completionMissing =
    isCompletingNow && (!lpjLink.trim() || !financeLink.trim());

  const addAssignee = () => {
    setAssignees((prev) => [...prev, { userName: "", role: "Member" }]);
  };
  const updateAssignee = (idx: number, patch: Partial<Assignee>) => {
    setAssignees((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  };
  const removeAssignee = (idx: number) => {
    setAssignees((prev) => prev.filter((_, i) => i !== idx));
  };

  const addContact = () => {
    setContactsTouched(true);
    setContacts((prev) => [
      ...prev,
      { instansi: "", picName: "", contact: "", keterangan: "" },
    ]);
  };
  const updateContactField = (idx: number, patch: Partial<Contact>) => {
    setContactsTouched(true);
    setContacts((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };
  const removeContactRow = (idx: number) => {
    setContactsTouched(true);
    setContacts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!title.trim() || !picName || !deadline) {
      toast.error("Please fill in title, PIC, and deadline");
      return;
    }
    if (completionMissing) {
      toast.error("Link LPJ dan Link Keuangan wajib diisi sebelum task diselesaikan");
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
        points,
        deadline: `${deadline}T00:00:00.000Z`,
        picName,
        budget: Number(budget) || 0,
        budgetRealization: Number(budgetRealization) || 0,
        note: note.trim() || undefined,
        googleDriveLink: googleDriveLink.trim() || null,
        lpjLink: lpjLink.trim() || null,
        financeLink: financeLink.trim() || null,
        attendeeCount: attendeeCount ? Number(attendeeCount) : undefined,
        lpjSubmitted,
        lpjSubmittedDate: lpjSubmitted
          ? task?.lpjSubmittedDate ?? new Date().toISOString()
          : null,
      };

      let taskIdForChildren: string | undefined;
      if (isEdit) {
        await updateTask({ taskId: task._id, ...data });
        taskIdForChildren = task._id as string;
        toast.success("Task updated");
      } else {
        const created = (await createTask({
          taskCode: generateTaskCode(),
          ...data,
        })) as { _id?: string; id?: string } | string | undefined;
        taskIdForChildren =
          typeof created === "string"
            ? created
            : created?._id ?? created?.id;
        toast.success("Task created");
      }

      if (taskIdForChildren) {
        // Sync assignees (always — backend handles re-credit if status is complete)
        await replaceAssignees({
          taskId: taskIdForChildren,
          assignees: assignees
            .filter((a) => a.userName.trim())
            .map((a) => ({ userName: a.userName.trim(), role: a.role })),
        });

        // Sync contacts diff (only if user touched them or first create)
        if (contactsTouched || !isEdit) {
          const existingMap = new Map(
            (existingContacts ?? []).map((c) => [c._id!, c]),
          );
          const sentIds = new Set(contacts.map((c) => c._id).filter(Boolean) as string[]);
          // Delete removed
          for (const [id] of existingMap) {
            if (!sentIds.has(id)) {
              await removeContact({ contactId: id });
            }
          }
          // Upsert remaining
          for (const c of contacts) {
            if (!c.instansi.trim()) continue;
            if (c._id) {
              await updateContact({
                contactId: c._id,
                instansi: c.instansi.trim(),
                picName: c.picName.trim(),
                contact: c.contact.trim(),
                keterangan: c.keterangan.trim(),
              });
            } else {
              await createContact({
                taskId: taskIdForChildren,
                instansi: c.instansi.trim(),
                picName: c.picName.trim(),
                contact: c.contact.trim(),
                keterangan: c.keterangan.trim(),
              });
            }
          }
        }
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
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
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
              <Select value={division} onValueChange={handleDivisionChange}>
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
              <Label htmlFor="task-points">Points</Label>
              <Input
                id="task-points"
                type="number"
                min={0}
                step={1}
                value={points}
                onChange={(e) => handlePointsChange(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Auto-suggest by division. Per-role bobot bisa diatur di Settings → Role Weights.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-attendees">Attendee Count</Label>
              <Input id="task-attendees" type="number" value={attendeeCount} onChange={(e) => setAttendeeCount(e.target.value)} placeholder="e.g. 25" />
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
            <Label htmlFor="task-drive" className="flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              Tautan Google Drive
            </Label>
            <Input
              id="task-drive"
              type="url"
              value={googleDriveLink}
              onChange={(e) => setGoogleDriveLink(e.target.value)}
              placeholder="https://drive.google.com/..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-note">Notes</Label>
            <Textarea id="task-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Additional details..." rows={3} />
          </div>

          {/* ── Assignees: distribute KPI points by role ─────────────────── */}
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-semibold">Pengurus yang Terlibat</Label>
                <p className="text-[11px] text-muted-foreground">
                  Poin KPI didistribusikan otomatis sesuai peran saat task selesai.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addAssignee}>
                <Plus className="w-3.5 h-3.5" /> Tambah
              </Button>
            </div>
            {assignees.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Belum ada — PIC akan otomatis dapat poin sebagai Member.
              </p>
            ) : (
              <div className="space-y-2">
                {assignees.map((a, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_120px_auto] gap-2 items-center">
                    <Select value={a.userName} onValueChange={(v) => updateAssignee(idx, { userName: v })}>
                      <SelectTrigger><SelectValue placeholder="Pilih anggota" /></SelectTrigger>
                      <SelectContent>
                        {memberNames.map((n) => (
                          <SelectItem key={n} value={n}>{n}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={a.role} onValueChange={(v) => updateAssignee(idx, { role: v as AssigneeRole })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLE_OPTIONS.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeAssignee(idx)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Contacts (Kontak Instansi Terkait) ────────────────────── */}
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-semibold">Kontak Instansi Terkait</Label>
                <p className="text-[11px] text-muted-foreground">
                  Bank data relasi — instansi, PIC, kontak, dan keterangan.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addContact}>
                <Plus className="w-3.5 h-3.5" /> Tambah
              </Button>
            </div>
            {contacts.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Belum ada kontak — tambahkan instansi yang kamu kolaborasi-kan.
              </p>
            ) : (
              <div className="space-y-3">
                {contacts.map((c, idx) => (
                  <div key={c._id ?? `new-${idx}`} className="space-y-2 rounded-md bg-muted/30 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground font-mono">#{idx + 1}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeContactRow(idx)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={c.instansi}
                        onChange={(e) => updateContactField(idx, { instansi: e.target.value })}
                        placeholder="Nama Instansi *"
                      />
                      <Input
                        value={c.picName}
                        onChange={(e) => updateContactField(idx, { picName: e.target.value })}
                        placeholder="Nama PIC"
                      />
                      <Input
                        value={c.contact}
                        onChange={(e) => updateContactField(idx, { contact: e.target.value })}
                        placeholder="Nomor Kontak / Email"
                      />
                      <Input
                        value={c.keterangan}
                        onChange={(e) => updateContactField(idx, { keterangan: e.target.value })}
                        placeholder="Keterangan"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Completion paperwork (mandatory when status=complete) ──── */}
          {(isCompletingNow || wasComplete) && (
            <div className="space-y-2 rounded-lg border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <Label className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    Wajib diisi sebelum status "Complete"
                  </Label>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/70">
                    Form LPJ dan laporan keuangan tidak bisa dilewati saat menyelesaikan task.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-lpj-link" className="text-xs">
                  Link Laporan Pertanggungjawaban (LPJ) *
                </Label>
                <Input
                  id="task-lpj-link"
                  type="url"
                  value={lpjLink}
                  onChange={(e) => setLpjLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-finance-link" className="text-xs">
                  Link Laporan Pemasukan & Pengeluaran *
                </Label>
                <Input
                  id="task-finance-link"
                  type="url"
                  value={financeLink}
                  onChange={(e) => setFinanceLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="bg-background"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Switch id="task-lpj" checked={lpjSubmitted} onCheckedChange={setLpjSubmitted} />
            <Label htmlFor="task-lpj">LPJ Submitted</Label>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || completionMissing}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Task"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
