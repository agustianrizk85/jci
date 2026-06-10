import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2, Clock, XCircle, FileText, MapPin, Users, Calendar,
  Wallet, Loader2, ThumbsUp, ThumbsDown,
} from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ConvexError } from "convex/values";
import { formatDate, formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type LpjStatus = "draft" | "submitted" | "approved" | "rejected";

const STATUS_CONFIG: Record<LpjStatus, { label: string; icon: typeof Clock; className: string }> = {
  draft: { label: "Draft", icon: FileText, className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  submitted: { label: "Pending Review", icon: Clock, className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" },
  approved: { label: "Approved", icon: CheckCircle2, className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
  rejected: { label: "Rejected", icon: XCircle, className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
};

export default function LpjDetailDialog({
  open,
  onOpenChange,
  reportId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: Id<"lpjReports">;
}) {
  const report = useQuery(api.lpjReports.getById, { id: reportId });
  const reviewLpj = useMutation(api.lpjReports.review);
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const isAdmin = currentUser?.role === "Admin";
  const [reviewNote, setReviewNote] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  if (report === undefined) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[95vh]">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </DialogContent>
      </Dialog>
    );
  }

  if (report === null) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report Not Found</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This LPJ report no longer exists. It may have been deleted.
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  const statusCfg = STATUS_CONFIG[report.status as LpjStatus];
  const StatusIcon = statusCfg.icon;
  const variance = report.budgetPlan > 0
    ? ((report.budgetActual - report.budgetPlan) / report.budgetPlan * 100)
    : 0;

  const handleReview = async (decision: "approved" | "rejected") => {
    setReviewing(true);
    try {
      await reviewLpj({
        id: reportId,
        decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      toast.success(`LPJ report ${decision}`);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to review report");
      }
    } finally {
      setReviewing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[95vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-border/50">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-muted-foreground">{report.taskCode}</span>
              <span className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold",
                statusCfg.className,
              )}>
                <StatusIcon className="w-3 h-3" />
                {statusCfg.label}
              </span>
            </div>
            <DialogTitle className="text-lg">{report.taskTitle}</DialogTitle>
            <DialogDescription>
              LPJ Accountability Report | {report.division}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6">
          {/* Event details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <DetailItem icon={Calendar} label="Event Date" value={formatDate(report.eventDate)} />
            {report.eventLocation && (
              <DetailItem icon={MapPin} label="Location" value={report.eventLocation} />
            )}
            <DetailItem icon={Users} label="Attendees" value={String(report.attendeeCount)} />
            <DetailItem icon={FileText} label="PIC" value={report.picName} />
          </div>

          {/* Financial details */}
          <div className="bg-muted/30 rounded-xl p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" /> Financial Summary
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Budget Plan (RAB)</p>
                <p className="font-bold text-sm">{formatCurrency(report.budgetPlan)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Actual Spending</p>
                <p className="font-bold text-sm">{formatCurrency(report.budgetActual)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Variance</p>
                <p className={cn(
                  "font-bold text-sm",
                  variance > 0
                    ? "text-red-600 dark:text-red-400"
                    : variance < 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-muted-foreground",
                )}>
                  {report.budgetPlan > 0
                    ? (variance > 0 ? `${variance.toFixed(1)}% over budget` : variance < 0 ? `${Math.abs(variance).toFixed(1)}% under budget` : "On budget")
                    : "—"
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-bold text-sm text-foreground mb-2">Description / Narrative</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {report.description}
            </p>
          </div>

          {/* Supporting images */}
          {report.supportingImages.length > 0 && (
            <div>
              <h4 className="font-bold text-sm text-foreground mb-2">
                Supporting Evidence ({report.supportingImages.length} file{report.supportingImages.length !== 1 ? "s" : ""})
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {report.supportingImages.map((img, idx) => (
                  <div
                    key={img.storageId}
                    className="aspect-square rounded-lg overflow-hidden border border-border/50 bg-muted/30"
                  >
                    {img.url ? (
                      <img
                        src={img.url}
                        alt={`Evidence ${idx + 1}`}
                        className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => window.open(img.url ?? "", "_blank")}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                        Unavailable
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submission info — hidden for drafts (no submission yet) */}
          {report.status !== "draft" && report.submittedBy && (
            <div className="text-xs text-muted-foreground border-t border-border/50 pt-3">
              Submitted by {report.submittedBy}{report.submittedAt ? ` on ${formatDate(report.submittedAt)}` : ""}
            </div>
          )}

          {/* Review info */}
          {report.reviewedBy && (
            <div className={cn(
              "rounded-xl p-4 text-sm",
              report.status === "approved"
                ? "bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800"
                : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800",
            )}>
              <p className="font-semibold mb-1">
                {report.status === "approved" ? "Approved" : "Rejected"} by {report.reviewedBy}
              </p>
              {report.reviewedAt && (
                <p className="text-xs text-muted-foreground mb-2">{formatDate(report.reviewedAt)}</p>
              )}
              {report.reviewNote && (
                <p className="text-muted-foreground">{report.reviewNote}</p>
              )}
            </div>
          )}

          {/* Review form (for admins on submitted reports) */}
          {report.status === "submitted" && isAdmin && (
            <div className="border-t border-border/50 pt-4 space-y-4">
              {!showReviewForm ? (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setShowReviewForm(true)}
                >
                  Review This Report
                </Button>
              ) : (
                <>
                  <h4 className="font-bold text-sm text-foreground">Review Decision</h4>
                  <div className="space-y-2">
                    <Label htmlFor="review-note">Review Note (optional)</Label>
                    <Textarea
                      id="review-note"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Add comments about this LPJ report..."
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button
                      className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleReview("approved")}
                      disabled={reviewing}
                    >
                      {reviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-4 h-4" />}
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1 gap-2"
                      onClick={() => handleReview("rejected")}
                      disabled={reviewing}
                    >
                      {reviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsDown className="w-4 h-4" />}
                      Reject
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
      <div>
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
