import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState } from "react";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import { Loader2, AlertTriangle } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type MemberWithAvatar = Doc<"users"> & { avatarUrl: string | null };

export default function MemberDeleteDialog({
  member,
  open,
  onOpenChange,
}: {
  member: MemberWithAvatar;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const deleteMember = useMutation(api.members.deleteMember);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteMember({ userId: member._id });
      toast.success(`${member.name ?? "Member"} has been removed`);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete member");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            Delete Member
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to remove{" "}
            <span className="font-semibold text-foreground">
              {member.name ?? "this member"}
            </span>{" "}
            from the organization? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting}
            className="cursor-pointer"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
            Delete Member
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
