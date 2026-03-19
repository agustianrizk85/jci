import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import { useState } from "react";
import { toast } from "sonner";
import { Star, Plus, MessageSquare, Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ConvexError } from "convex/values";
import { formatDate } from "@/pages/app/_components/status-badges.tsx";

import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";

export default function SurveyTab() {
  const summary = useQuery(api.surveys.getSummary, {});
  const members = useQuery(api.members.listAll, {});
  const [createOpen, setCreateOpen] = useState(false);

  if (summary === undefined || members === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const memberNames = members.map((m) => m.name ?? "").filter(Boolean);
  const overallAvg = summary.summaries.length > 0
    ? summary.summaries.reduce((s, p) => s + p.avgRating, 0) / summary.summaries.filter((p) => p.responseCount > 0).length || 0
    : 0;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <SummaryCard label="Total Responses" value={String(summary.totalResponses)} />
        <SummaryCard label="Average Rating" value={overallAvg > 0 ? `${overallAvg.toFixed(1)} / 5` : "No data"} />
        <SummaryCard label="Projects Rated" value={`${summary.summaries.filter((p) => p.responseCount > 0).length} of ${summary.projectNames.length}`} />
      </div>

      {/* Add survey button */}
      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Submit Survey
        </Button>
      </div>

      {/* Project ratings table */}
      {summary.summaries.filter((p) => p.responseCount > 0).length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquare /></EmptyMedia>
            <EmptyTitle>No surveys yet</EmptyTitle>
            <EmptyDescription>Submit the first project feedback survey</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={() => setCreateOpen(true)}>Submit Survey</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <ProjectRatingsTable summaries={summary.summaries.filter((s) => s.responseCount > 0)} />
          <RecentSurveys surveys={summary.recentSurveys} />
        </>
      )}

      {createOpen && (
        <SurveyFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          projectNames={summary.projectNames}
          memberNames={memberNames}
        />
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 bg-card border border-border/50 rounded-xl">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-foreground mt-1">{value}</p>
    </div>
  );
}

function ProjectRatingsTable({ summaries }: { summaries: Array<{ projectName: string; responseCount: number; avgRating: number }> }) {
  return (
    <div className="bg-card border border-border/50 rounded-xl">
      <div className="p-5 border-b border-border/50">
        <h3 className="font-bold text-foreground">Project Ratings</h3>
        <p className="text-xs text-muted-foreground">Average ratings by project</p>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Project</TableHead>
              <TableHead className="font-semibold text-center">Responses</TableHead>
              <TableHead className="font-semibold text-center">Avg Rating</TableHead>
              <TableHead className="font-semibold">Stars</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summaries.map((s) => (
              <TableRow key={s.projectName} className="hover:bg-muted/30">
                <TableCell className="font-medium">{s.projectName}</TableCell>
                <TableCell className="text-center font-mono text-sm">{s.responseCount}</TableCell>
                <TableCell className="text-center font-mono text-sm">{s.avgRating.toFixed(1)}</TableCell>
                <TableCell><StarDisplay rating={s.avgRating} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function RecentSurveys({ surveys }: { surveys: Array<{ _id: string; projectName: string; respondentName: string; overallRating: number; feedback?: string; submittedAt: string }> }) {
  const removeSurvey = useMutation(api.surveys.remove);

  const handleDelete = async (id: string) => {
    try {
      await removeSurvey({ surveyId: id as Id<"surveys"> });
      toast.success("Survey deleted");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete survey");
      }
    }
  };

  return (
    <div className="bg-card border border-border/50 rounded-xl">
      <div className="p-5 border-b border-border/50">
        <h3 className="font-bold text-foreground">Recent Responses</h3>
        <p className="text-xs text-muted-foreground">Latest survey submissions</p>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Respondent</TableHead>
              <TableHead className="font-semibold">Project</TableHead>
              <TableHead className="font-semibold text-center">Rating</TableHead>
              <TableHead className="font-semibold">Feedback</TableHead>
              <TableHead className="font-semibold">Date</TableHead>
              <TableHead className="font-semibold w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {surveys.map((s) => (
              <TableRow key={s._id} className="hover:bg-muted/30">
                <TableCell className="font-medium">{s.respondentName}</TableCell>
                <TableCell className="text-sm">{s.projectName}</TableCell>
                <TableCell className="text-center"><StarDisplay rating={s.overallRating} /></TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{s.feedback || "-"}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{formatDate(s.submittedAt)}</TableCell>
                <TableCell>
                  <Button size="icon-sm" variant="ghost" onClick={() => handleDelete(s._id)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "w-3.5 h-3.5",
            i < Math.round(rating) ? "text-amber-500 fill-amber-500" : "text-muted-foreground/30",
          )}
        />
      ))}
    </div>
  );
}

function SurveyFormDialog({
  open,
  onOpenChange,
  projectNames,
  memberNames,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectNames: string[];
  memberNames: string[];
}) {
  const createSurvey = useMutation(api.surveys.create);
  const [project, setProject] = useState("");
  const [respondent, setRespondent] = useState("");
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!project || !respondent || rating === 0) {
      toast.error("Please select a project, respondent, and rating");
      return;
    }
    setSaving(true);
    try {
      await createSurvey({
        projectName: project,
        respondentName: respondent,
        overallRating: rating,
        feedback: feedback.trim() || undefined,
      });
      toast.success("Survey submitted");
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to submit survey");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Submit Survey</DialogTitle>
          <DialogDescription>Rate a completed project</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Project *</Label>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
              <SelectContent>
                {projectNames.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Respondent *</Label>
            <Select value={respondent} onValueChange={setRespondent}>
              <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
              <SelectContent>
                {memberNames.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Rating *</Label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} onClick={() => setRating(v)} className="p-0.5">
                  <Star className={cn("w-7 h-7 transition-colors", v <= rating ? "text-amber-500 fill-amber-500" : "text-muted-foreground/30 hover:text-amber-300")} />
                </button>
              ))}
              {rating > 0 && <span className="ml-2 text-sm font-semibold text-foreground">{rating}/5</span>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="survey-feedback">Feedback (optional)</Label>
            <Textarea id="survey-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Share your thoughts..." rows={3} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
