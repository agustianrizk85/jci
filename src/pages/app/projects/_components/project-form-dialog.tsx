import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Link2, AlertCircle } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";
import { toDateInputValue, getDefaultPoints } from "@/lib/utils.ts";

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type ProjectStatus = "planned" | "in_progress" | "completed" | "cancelled";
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
  const replaceAssignees = useMutation(api.projectAssignees.replaceAll);
  const createContact = useMutation(api.projectContacts.create);
  const updateContact = useMutation(api.projectContacts.update);
  const removeContact = useMutation(api.projectContacts.remove);
  const isEdit = !!project;

  const existingContacts = useQuery(
    api.projectContacts.listByProject,
    isEdit ? { projectId: project!._id } : "skip",
  ) as Contact[] | undefined;
  const existingAssignees = useQuery(
    api.projectAssignees.listByProject,
    isEdit ? { projectId: project!._id } : "skip",
  ) as { userName: string; role: AssigneeRole }[] | undefined;

  const [name, setName] = useState(project?.name ?? "");
  const [ownerName, setOwnerName] = useState(project?.ownerName ?? "");
  const initialDivision = project?.division ?? (divisions[0] ?? "");
  const [division, setDivision] = useState(initialDivision);
  const [startDate, setStartDate] = useState(toDateInputValue(project?.startDate));
  const [endDate, setEndDate] = useState(toDateInputValue(project?.endDate));
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "planned");
  const [points, setPoints] = useState<number>(
    project?.points ?? getDefaultPoints(initialDivision),
  );
  const [pointsManuallySet, setPointsManuallySet] = useState(!!project);
  const [googleDriveLink, setGoogleDriveLink] = useState(project?.googleDriveLink ?? "");
  const [lpjLink, setLpjLink] = useState(project?.lpjLink ?? "");
  const [financeLink, setFinanceLink] = useState(project?.financeLink ?? "");
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsTouched, setContactsTouched] = useState(false);
  const [saving, setSaving] = useState(false);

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

  const isCompletingNow = status === "completed";
  const wasComplete = project?.status === "completed";
  const completionMissing =
    isCompletingNow && (!lpjLink.trim() || !financeLink.trim());

  const addAssignee = () =>
    setAssignees((prev) => [...prev, { userName: "", role: "Member" }]);
  const updateAssignee = (idx: number, patch: Partial<Assignee>) =>
    setAssignees((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  const removeAssignee = (idx: number) =>
    setAssignees((prev) => prev.filter((_, i) => i !== idx));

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
    if (!name.trim() || !ownerName.trim() || !startDate || !endDate) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (completionMissing) {
      toast.error("Link LPJ dan Link Keuangan wajib diisi sebelum project diselesaikan");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        ownerName: ownerName.trim(),
        division,
        startDate: `${startDate}T00:00:00.000Z`,
        endDate: `${endDate}T00:00:00.000Z`,
        status,
        points,
        googleDriveLink: googleDriveLink.trim() || null,
        lpjLink: lpjLink.trim() || null,
        financeLink: financeLink.trim() || null,
      };

      let projectIdForChildren: string | undefined;
      if (isEdit) {
        await updateProject({ projectId: project._id, ...payload });
        projectIdForChildren = project._id as string;
        toast.success("Project updated");
      } else {
        const created = (await createProject(payload)) as
          | { _id?: string; id?: string }
          | string
          | undefined;
        projectIdForChildren =
          typeof created === "string" ? created : created?._id ?? created?.id;
        toast.success("Project created");
      }

      if (projectIdForChildren) {
        await replaceAssignees({
          projectId: projectIdForChildren,
          assignees: assignees
            .filter((a) => a.userName.trim())
            .map((a) => ({ userName: a.userName.trim(), role: a.role })),
        });

        if (contactsTouched || !isEdit) {
          const existingMap = new Map(
            (existingContacts ?? []).map((c) => [c._id!, c]),
          );
          const sentIds = new Set(contacts.map((c) => c._id).filter(Boolean) as string[]);
          for (const [id] of existingMap) {
            if (!sentIds.has(id)) {
              await removeContact({ contactId: id });
            }
          }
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
                projectId: projectIdForChildren,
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
        toast.error("Failed to save project");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Project" : "New Project"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `Editing "${project.name}"` : "Create a new project"}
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
              <Select value={division} onValueChange={handleDivisionChange}>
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

          <div className="grid grid-cols-2 gap-4">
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
            <div className="space-y-2">
              <Label htmlFor="proj-points">Points</Label>
              <Input
                id="proj-points"
                type="number"
                min={0}
                step={1}
                value={points}
                onChange={(e) => handlePointsChange(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="proj-drive" className="flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              Tautan Google Drive
            </Label>
            <Input
              id="proj-drive"
              type="url"
              value={googleDriveLink}
              onChange={(e) => setGoogleDriveLink(e.target.value)}
              placeholder="https://drive.google.com/..."
            />
          </div>

          {/* Assignees */}
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-semibold">Pengurus yang Terlibat</Label>
                <p className="text-[11px] text-muted-foreground">
                  Poin KPI per role di-credit otomatis saat project di-Complete-kan.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addAssignee}>
                <Plus className="w-3.5 h-3.5" /> Tambah
              </Button>
            </div>
            {assignees.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Belum ada — Owner akan dapat poin sebagai Member.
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

          {/* Contacts */}
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-semibold">Kontak Instansi Terkait</Label>
                <p className="text-[11px] text-muted-foreground">
                  Bank data relasi (instansi/PIC/kontak/keterangan).
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addContact}>
                <Plus className="w-3.5 h-3.5" /> Tambah
              </Button>
            </div>
            {contacts.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Belum ada kontak.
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

          {/* Completion paperwork */}
          {(isCompletingNow || wasComplete) && (
            <div className="space-y-2 rounded-lg border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <Label className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    Wajib diisi sebelum status "Completed"
                  </Label>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/70">
                    LPJ dan laporan keuangan harus tercatat saat project di-finalisasi.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="proj-lpj-link" className="text-xs">
                  Link Laporan Pertanggungjawaban (LPJ) *
                </Label>
                <Input
                  id="proj-lpj-link"
                  type="url"
                  value={lpjLink}
                  onChange={(e) => setLpjLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="proj-finance-link" className="text-xs">
                  Link Laporan Pemasukan & Pengeluaran *
                </Label>
                <Input
                  id="proj-finance-link"
                  type="url"
                  value={financeLink}
                  onChange={(e) => setFinanceLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="bg-background"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || completionMissing}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Project"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
