import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent,
} from "@/components/ui/empty.tsx";
import { useState } from "react";
import { toast } from "sonner";
import {
  Plus, FileCheck, Eye, Pencil, Trash2, Loader2, Search,
  CheckCircle2, Clock, XCircle, FileText,
} from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ConvexError } from "convex/values";
import { formatDate, formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { Input } from "@/components/ui/input.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import LpjFormDialog from "./lpj-form-dialog.tsx";
import LpjDetailDialog from "./lpj-detail-dialog.tsx";
import { useIsAdmin } from "@/hooks/use-is-admin.ts";

type LpjStatus = "draft" | "submitted" | "approved" | "rejected";

const STATUS_CONFIG: Record<LpjStatus, { label: string; icon: typeof Clock; className: string }> = {
  draft: { label: "Draft", icon: FileText, className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  submitted: { label: "Submitted", icon: Clock, className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" },
  approved: { label: "Approved", icon: CheckCircle2, className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
  rejected: { label: "Rejected", icon: XCircle, className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
};

export default function LpjTab() {
  const reports = useQuery(api.lpjReports.listAll, {});
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const removeLpj = useMutation(api.lpjReports.remove);
  const isAdmin = useIsAdmin();
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<Id<"lpjReports"> | null>(null);
  const [viewId, setViewId] = useState<Id<"lpjReports"> | null>(null);
  const [deletingId, setDeletingId] = useState<Id<"lpjReports"> | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  if (reports === undefined) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const filtered = reports.filter((r) => {
    const matchSearch =
      search === "" ||
      r.taskTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.taskCode.toLowerCase().includes(search.toLowerCase()) ||
      r.picName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleDelete = async (id: Id<"lpjReports">, title: string) => {
    setDeletingId(id);
    try {
      await removeLpj({ id });
      toast.success(`LPJ for "${title}" deleted`);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const draftCount = reports.filter((r) => r.status === "draft").length;
  const submittedCount = reports.filter((r) => r.status === "submitted").length;
  const approvedCount = reports.filter((r) => r.status === "approved").length;
  const rejectedCount = reports.filter((r) => r.status === "rejected").length;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total" value={String(reports.length)} />
        <StatCard label="Drafts" value={String(draftCount)} color="text-slate-600 dark:text-slate-400" />
        <StatCard label="Pending Review" value={String(submittedCount)} color="text-amber-600 dark:text-amber-400" />
        <StatCard label="Approved" value={String(approvedCount)} color="text-emerald-600 dark:text-emerald-400" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by task, code, or PIC..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="w-4 h-4" /> New LPJ Report
        </Button>
      </div>

      {/* Content */}
      {reports.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><FileCheck /></EmptyMedia>
            <EmptyTitle>No LPJ reports yet</EmptyTitle>
            <EmptyDescription>
              Create an accountability report for a completed task
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create LPJ Report
            </Button>
          </EmptyContent>
        </Empty>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="font-medium">No matching reports found</p>
          <p className="text-sm mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((report) => {
            const statusCfg = STATUS_CONFIG[report.status as LpjStatus];
            const StatusIcon = statusCfg.icon;
            const variance = report.budgetPlan > 0
              ? ((report.budgetActual - report.budgetPlan) / report.budgetPlan * 100)
              : 0;
            const isOwner =
              currentUser?._id !== undefined &&
              report.submittedById === currentUser._id;
            // Semua user yang login bisa edit & hapus LPJ (gak peduli status & role)
            void isAdmin;
            void isOwner;
            const canEdit = !!currentUser?._id;
            const canDelete = !!currentUser?._id;

            return (
              <div
                key={report._id}
                className="bg-card border border-border/50 rounded-xl p-4 sm:p-5 hover:border-primary/20 hover:shadow-sm transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* Left: info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-xs font-mono text-muted-foreground">{report.taskCode}</span>
                      <span className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold",
                        statusCfg.className,
                      )}>
                        <StatusIcon className="w-3 h-3" />
                        {statusCfg.label}
                      </span>
                      {report.status === "rejected" && rejectedCount > 0 && (
                        <span className="text-xs text-red-600 dark:text-red-400">Needs revision</span>
                      )}
                    </div>

                    <h4 className="font-bold text-foreground text-sm truncate">{report.taskTitle}</h4>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                      <span>PIC: {report.picName}</span>
                      <span>Division: {report.division}</span>
                      <span>Event: {formatDate(report.eventDate)}</span>
                      <span>Attendees: {report.attendeeCount}</span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs">
                      <span>Budget: {formatCurrency(report.budgetPlan)}</span>
                      <span>Actual: {formatCurrency(report.budgetActual)}</span>
                      {report.budgetPlan > 0 && (
                        <span className={cn(
                          "font-semibold",
                          variance > 0
                            ? "text-red-600 dark:text-red-400"
                            : variance < 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground",
                        )}>
                          {variance > 0 ? `${variance.toFixed(0)}% over` : variance < 0 ? `${Math.abs(variance).toFixed(0)}% under` : "On budget"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="ghost" className="gap-1.5 text-xs h-8" onClick={() => setViewId(report._id)}>
                      <Eye className="w-3.5 h-3.5" /> View
                    </Button>
                    {canEdit && (
                      <Button size="sm" variant="ghost" className="gap-1.5 text-xs h-8" onClick={() => setEditId(report._id)}>
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="gap-1.5 text-xs h-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(report._id, report.taskTitle)}
                        disabled={deletingId === report._id}
                      >
                        {deletingId === report._id
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <Trash2 className="w-3.5 h-3.5" />
                        }
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      {createOpen && (
        <LpjFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      )}
      {editId && (
        <LpjFormDialog
          open={!!editId}
          onOpenChange={(open) => { if (!open) setEditId(null); }}
          reportId={editId}
        />
      )}
      {viewId && (
        <LpjDetailDialog
          open={!!viewId}
          onOpenChange={(open) => { if (!open) setViewId(null); }}
          reportId={viewId}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="p-4 bg-card border border-border/50 rounded-xl">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("text-lg font-bold mt-1", color ?? "text-foreground")}>{value}</p>
    </div>
  );
}
