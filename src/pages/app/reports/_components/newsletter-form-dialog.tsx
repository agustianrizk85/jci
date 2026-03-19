import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { Plus, Loader2, X, GripVertical, ImagePlus } from "lucide-react";
import { ConvexError } from "convex/values";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type PageImage = {
  storageId: Id<"_storage">;
  url: string | null;
};

type PendingUpload = {
  tempId: string;
  file: File;
  preview: string;
};

export default function NewsletterFormDialog({
  open,
  onOpenChange,
  newsletterId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newsletterId?: Id<"newsletters">;
}) {
  const newsletter = useQuery(
    api.newsletters.getById,
    newsletterId ? { id: newsletterId } : "skip",
  );
  const isEdit = !!newsletterId;
  const isLoading = isEdit && newsletter === undefined;

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <NewsletterFormContent
        newsletter={newsletter ?? undefined}
        isEdit={isEdit}
        onClose={() => onOpenChange(false)}
      />
    </Dialog>
  );
}

function NewsletterFormContent({
  newsletter,
  isEdit,
  onClose,
}: {
  newsletter?: {
    _id: Id<"newsletters">;
    title: string;
    description?: string;
    coverImageId?: Id<"_storage">;
    coverUrl: string | null;
    pageUrls: PageImage[];
    status: "draft" | "published" | "sent";
  };
  isEdit: boolean;
  onClose: () => void;
}) {
  const createNewsletter = useMutation(api.newsletters.create);
  const updateNewsletter = useMutation(api.newsletters.update);
  const generateUploadUrl = useMutation(api.newsletters.generateUploadUrl);

  const [title, setTitle] = useState(newsletter?.title ?? "");
  const [description, setDescription] = useState(newsletter?.description ?? "");
  const [existingPages, setExistingPages] = useState<PageImage[]>(
    newsletter?.pageUrls ?? [],
  );
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    // Reset input so same file can be re-selected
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
    setExistingPages((prev) => prev.filter((p) => p.storageId !== storageId));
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

  const handleSave = async (status: "draft" | "published") => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (existingPages.length === 0 && pendingUploads.length === 0) {
      toast.error("Add at least one page image");
      return;
    }

    setSaving(true);
    setUploading(pendingUploads.length > 0);

    try {
      // Upload new images
      let newStorageIds: Id<"_storage">[] = [];
      if (pendingUploads.length > 0) {
        newStorageIds = await uploadFiles(pendingUploads.map((p) => p.file));
      }
      setUploading(false);

      const allPageIds = [
        ...existingPages.map((p) => p.storageId),
        ...newStorageIds,
      ];

      // Use first page as cover if no cover exists
      const coverImageId = allPageIds[0] ?? undefined;

      if (isEdit && newsletter) {
        await updateNewsletter({
          id: newsletter._id,
          title: title.trim(),
          description: description.trim() || undefined,
          coverImageId,
          pageImageIds: allPageIds,
          status,
        });
        toast.success("Newsletter updated");
      } else {
        await createNewsletter({
          title: title.trim(),
          description: description.trim() || undefined,
          coverImageId,
          pageImageIds: allPageIds,
          status,
        });
        toast.success("Newsletter created");
      }

      // Clean up previews
      pendingUploads.forEach((p) => URL.revokeObjectURL(p.preview));
      onClose();
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to save newsletter");
      }
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const totalPages = existingPages.length + pendingUploads.length;

  return (
    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit Newsletter" : "New Newsletter"}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? `Editing "${newsletter?.title}"`
            : "Upload designed pages to create a visual newsletter"}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5 py-2">
        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="nl-title">Title *</Label>
          <Input
            id="nl-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. JCI Jakarta Newsletter - March 2026"
          />
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="nl-desc">Description</Label>
          <Textarea
            id="nl-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this newsletter edition..."
            rows={2}
          />
        </div>

        {/* Pages */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>
              Newsletter Pages *{" "}
              <span className="text-muted-foreground font-normal">
                ({totalPages} page{totalPages !== 1 ? "s" : ""})
              </span>
            </Label>
          </div>

          {/* Page grid */}
          {totalPages > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Existing pages */}
              {existingPages.map((page, idx) => (
                <div
                  key={page.storageId}
                  className="relative group aspect-[3/4] rounded-lg overflow-hidden border border-border/50 bg-muted/30"
                >
                  {page.url ? (
                    <img
                      src={page.url}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      Loading...
                    </div>
                  )}
                  <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {idx + 1}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExisting(page.storageId)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Pending uploads */}
              {pendingUploads.map((upload, idx) => (
                <div
                  key={upload.tempId}
                  className="relative group aspect-[3/4] rounded-lg overflow-hidden border-2 border-dashed border-primary/30 bg-primary/5"
                >
                  <img
                    src={upload.preview}
                    alt={`New page ${idx + 1}`}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute top-1.5 left-1.5 bg-primary/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {existingPages.length + idx + 1}
                  </div>
                  <button
                    type="button"
                    onClick={() => removePending(upload.tempId)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="absolute bottom-0 inset-x-0 bg-primary/80 text-white text-[10px] text-center py-0.5 font-medium">
                    New
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add pages button */}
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
            Add Page Images
          </Button>
          <p className="text-[11px] text-muted-foreground">
            Upload designed newsletter pages as images (JPG/PNG). Max 10MB per image. The first image will be used as the cover.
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
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {uploading ? "Uploading..." : "Save Draft"}
        </Button>
        <Button
          onClick={() => handleSave("published")}
          disabled={saving}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {uploading ? "Uploading..." : "Publish"}
        </Button>
      </div>
    </DialogContent>
  );
}
