import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ChevronLeft, ChevronRight, Mail } from "lucide-react";
import { useState } from "react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

export default function NewsletterViewDialog({
  open,
  onOpenChange,
  newsletterId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newsletterId: Id<"newsletters">;
}) {
  const newsletter = useQuery(api.newsletters.getById, { id: newsletterId });
  const [currentPage, setCurrentPage] = useState(0);

  if (newsletter === undefined) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-3xl max-h-[95vh]">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="aspect-[3/4] w-full rounded-xl" />
        </DialogContent>
      </Dialog>
    );
  }

  if (newsletter === null) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Newsletter Not Found</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This newsletter no longer exists.
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  const pages = newsletter.pageUrls ?? [];
  const totalPages = pages.length;
  const canPrev = currentPage > 0;
  const canNext = currentPage < totalPages - 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[95vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border/50 px-6 py-4">
          <DialogHeader>
            <DialogTitle className="text-lg">{newsletter.title}</DialogTitle>
            {newsletter.description && (
              <DialogDescription>{newsletter.description}</DialogDescription>
            )}
          </DialogHeader>

          {/* Page navigation */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-3">
              <Button
                size="icon-sm"
                variant="secondary"
                onClick={() => setCurrentPage((p) => p - 1)}
                disabled={!canPrev}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium text-muted-foreground">
                Page {currentPage + 1} of {totalPages}
              </span>
              <Button
                size="icon-sm"
                variant="secondary"
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={!canNext}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Page image */}
        <div className="px-4 pb-6 pt-2">
          {totalPages === 0 ? (
            <div className="aspect-[3/4] bg-muted/50 rounded-lg flex flex-col items-center justify-center text-muted-foreground gap-3">
              <Mail className="w-10 h-10 text-muted-foreground/40" />
              <p className="text-sm font-medium">No pages uploaded yet</p>
              <p className="text-xs">Edit this newsletter to add page images</p>
            </div>
          ) : pages[currentPage]?.url ? (
            <img
              src={pages[currentPage].url ?? undefined}
              alt={`${newsletter.title} - Page ${currentPage + 1}`}
              className="w-full rounded-lg shadow-lg"
            />
          ) : (
            <div className="aspect-[3/4] bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
              Image unavailable
            </div>
          )}
        </div>

        {/* Thumbnail strip */}
        {totalPages > 1 && (
          <div className="px-4 pb-4">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {pages.map((page, idx) => (
                <button
                  key={page.storageId}
                  type="button"
                  onClick={() => setCurrentPage(idx)}
                  className={`shrink-0 w-16 aspect-[3/4] rounded-md overflow-hidden border-2 transition-colors ${
                    idx === currentPage
                      ? "border-primary ring-1 ring-primary/30"
                      : "border-border/50 opacity-60 hover:opacity-100"
                  }`}
                >
                  {page.url ? (
                    <img
                      src={page.url}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
