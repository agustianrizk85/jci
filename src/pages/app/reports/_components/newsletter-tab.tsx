import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Mail, Pencil, Trash2, Send, Loader2, FileText } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ConvexError } from "convex/values";
import { formatDate } from "@/pages/app/_components/status-badges.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

export default function NewsletterTab() {
  const newsletters = useQuery(api.newsletters.listAll, {});
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<Doc<"newsletters"> | null>(null);

  if (newsletters === undefined) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Newsletters" value={String(newsletters.length)} />
        <StatCard label="Drafts" value={String(newsletters.filter((n) => n.status === "draft").length)} />
        <StatCard label="Sent" value={String(newsletters.filter((n) => n.status === "sent").length)} />
      </div>

      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> New Newsletter
        </Button>
      </div>

      {newsletters.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Mail /></EmptyMedia>
            <EmptyTitle>No newsletters yet</EmptyTitle>
            <EmptyDescription>Create your first newsletter to share updates</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={() => setCreateOpen(true)}>Create Newsletter</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="space-y-3">
          {newsletters.map((nl) => (
            <NewsletterCard key={nl._id} newsletter={nl} onEdit={setEditItem} />
          ))}
        </div>
      )}

      {(createOpen || editItem) && (
        <NewsletterFormDialog
          open={createOpen || !!editItem}
          onOpenChange={(open) => { if (!open) { setCreateOpen(false); setEditItem(null); } }}
          newsletter={editItem ?? undefined}
        />
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 bg-card border border-border/50 rounded-xl">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-foreground mt-1">{value}</p>
    </div>
  );
}

function NewsletterCard({ newsletter, onEdit }: { newsletter: Doc<"newsletters">; onEdit: (nl: Doc<"newsletters">) => void }) {
  const removeNewsletter = useMutation(api.newsletters.remove);
  const updateNewsletter = useMutation(api.newsletters.update);

  const handleDelete = async () => {
    try {
      await removeNewsletter({ id: newsletter._id });
      toast.success("Newsletter deleted");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete");
      }
    }
  };

  const handleMarkSent = async () => {
    try {
      await updateNewsletter({ id: newsletter._id, status: "sent" });
      toast.success("Marked as sent");
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={cn(
            "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
            newsletter.status === "sent"
              ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
              : "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
          )}>
            {newsletter.status === "sent" ? <Send className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-foreground text-sm">{newsletter.title}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatDate(newsletter.generatedAt)} &middot;{" "}
              <span className={cn(
                "font-semibold",
                newsletter.status === "sent" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
              )}>
                {newsletter.status === "draft" ? "Draft" : "Sent"}
              </span>
            </p>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2 whitespace-pre-wrap">{newsletter.content}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {newsletter.status === "draft" && (
            <Button size="icon-sm" variant="ghost" onClick={handleMarkSent} title="Mark as sent">
              <Send className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" onClick={() => onEdit(newsletter)}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={handleDelete}>
            <Trash2 className="w-3.5 h-3.5 text-destructive" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function NewsletterFormDialog({
  open,
  onOpenChange,
  newsletter,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newsletter?: Doc<"newsletters">;
}) {
  const createNewsletter = useMutation(api.newsletters.create);
  const updateNewsletter = useMutation(api.newsletters.update);
  const isEdit = !!newsletter;

  const [title, setTitle] = useState(newsletter?.title ?? "");
  const [content, setContent] = useState(newsletter?.content ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    setSaving(true);
    try {
      if (isEdit) {
        await updateNewsletter({ id: newsletter._id, title: title.trim(), content: content.trim() });
        toast.success("Newsletter updated");
      } else {
        await createNewsletter({ title: title.trim(), content: content.trim(), status: "draft" });
        toast.success("Newsletter created");
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to save");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Newsletter" : "New Newsletter"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `Editing "${newsletter.title}"` : "Compose a newsletter for the team"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="nl-title">Title *</Label>
            <Input id="nl-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. JCI Jakarta Monthly Update - January 2026" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nl-content">Content *</Label>
            <Textarea id="nl-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your newsletter content here..." rows={10} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Draft"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
