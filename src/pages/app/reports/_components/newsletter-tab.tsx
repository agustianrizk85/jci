import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Mail, Trash2, Eye, Pencil, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ConvexError } from "convex/values";
import { formatDate } from "@/pages/app/_components/status-badges.tsx";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import NewsletterFormDialog from "./newsletter-form-dialog.tsx";
import NewsletterViewDialog from "./newsletter-view-dialog.tsx";

type NewsletterListItem = {
  _id: Id<"newsletters">;
  _creationTime: number;
  title: string;
  description?: string;
  coverUrl: string | null;
  pageImageIds?: Id<"_storage">[];
  generatedAt: string;
  status: "draft" | "published" | "sent";
};

export default function NewsletterTab() {
  const newsletters = useQuery(api.newsletters.listAll, {});
  const removeNewsletter = useMutation(api.newsletters.remove);
  // Original behavior: any signed-in user can publish/edit/delete newsletters.
  const isAdmin = true;
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<Id<"newsletters"> | null>(null);
  const [viewId, setViewId] = useState<Id<"newsletters"> | null>(null);
  const [deletingId, setDeletingId] = useState<Id<"newsletters"> | null>(null);

  if (newsletters === undefined) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const handleDelete = async (id: Id<"newsletters">, title: string) => {
    setDeletingId(id);
    try {
      await removeNewsletter({ id });
      toast.success(`"${title}" deleted`);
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

  const draftCount = newsletters.filter((n) => n.status === "draft").length;
  const publishedCount = newsletters.filter((n) => n.status === "published" || n.status === "sent").length;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total" value={String(newsletters.length)} />
        <StatCard label="Drafts" value={String(draftCount)} />
        <StatCard label="Published" value={String(publishedCount)} />
      </div>

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Newsletter
          </Button>
        </div>
      )}

      {newsletters.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Mail /></EmptyMedia>
            <EmptyTitle>No newsletters yet</EmptyTitle>
            <EmptyDescription>Create your first visual newsletter to share updates</EmptyDescription>
          </EmptyHeader>
          {isAdmin && (
            <EmptyContent>
              <Button size="sm" onClick={() => setCreateOpen(true)}>Create Newsletter</Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {newsletters.map((nl) => (
            <NewsletterCard
              key={nl._id}
              newsletter={nl}
              isAdmin={isAdmin}
              onView={() => setViewId(nl._id)}
              onEdit={() => setEditId(nl._id)}
              onDelete={() => handleDelete(nl._id, nl.title)}
              isDeleting={deletingId === nl._id}
            />
          ))}
        </div>
      )}

      {/* Create dialog */}
      {createOpen && (
        <NewsletterFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      )}

      {/* Edit dialog */}
      {editId && (
        <NewsletterFormDialog
          open={!!editId}
          onOpenChange={(open) => { if (!open) setEditId(null); }}
          newsletterId={editId}
        />
      )}

      {/* View dialog */}
      {viewId && (
        <NewsletterViewDialog
          open={!!viewId}
          onOpenChange={(open) => { if (!open) setViewId(null); }}
          newsletterId={viewId}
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

function NewsletterCard({
  newsletter,
  isAdmin,
  onView,
  onEdit,
  onDelete,
  isDeleting,
}: {
  newsletter: NewsletterListItem;
  isAdmin: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  return (
    <div className="bg-card border border-border/50 rounded-xl overflow-hidden group hover:shadow-lg hover:shadow-primary/5 hover:border-primary/20 transition-all">
      {/* Cover image */}
      <div
        className="aspect-[3/4] bg-muted/50 relative cursor-pointer overflow-hidden"
        onClick={onView}
      >
        {newsletter.coverUrl ? (
          <img
            src={newsletter.coverUrl}
            alt={newsletter.title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Mail className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}

        {/* Status badge overlay */}
        <div className="absolute top-3 left-3">
          <span className={cn(
            "text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full",
            newsletter.status === "published" || newsletter.status === "sent"
              ? "bg-emerald-500/90 text-white"
              : "bg-amber-500/90 text-white",
          )}>
            {newsletter.status}
          </span>
        </div>

        {/* Page count badge */}
        <div className="absolute top-3 right-3">
          <span className="text-[11px] font-semibold bg-black/60 text-white px-2 py-1 rounded-full">
            {(newsletter.pageImageIds ?? []).length} page{(newsletter.pageImageIds ?? []).length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h4 className="font-bold text-foreground text-sm truncate">{newsletter.title}</h4>
        {newsletter.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{newsletter.description}</p>
        )}
        <p className="text-[11px] text-muted-foreground mt-2">{formatDate(newsletter.generatedAt)}</p>

        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-border/50">
          <Button size="sm" variant="ghost" className="flex-1 gap-1.5 text-xs h-8" onClick={onView}>
            <Eye className="w-3.5 h-3.5" /> View
          </Button>
          {isAdmin && (
            <>
              <Button size="sm" variant="ghost" className="flex-1 gap-1.5 text-xs h-8" onClick={onEdit}>
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="gap-1.5 text-xs h-8 text-destructive hover:text-destructive"
                onClick={onDelete}
                disabled={isDeleting}
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
