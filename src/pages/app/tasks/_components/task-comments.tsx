import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import { formatDistanceToNow } from "date-fns";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { useAuth } from "@/hooks/use-auth.ts";

export default function TaskComments({ taskId }: { taskId: Id<"tasks"> }) {
  const comments = useQuery(api.comments.listByTask, { taskId });
  const createComment = useMutation(api.comments.create);
  const removeComment = useMutation(api.comments.remove);
  const { user } = useAuth();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const currentToken = user?.profile.sub
    ? `https://hercules.app|${user.profile.sub}`
    : null;

  const handleSubmit = async () => {
    if (!body.trim()) return;
    setSending(true);
    try {
      await createComment({ taskId, body: body.trim() });
      setBody("");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to post comment");
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (commentId: Id<"comments">) => {
    try {
      await removeComment({ commentId });
      toast.success("Comment deleted");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete comment");
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (comments === undefined) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Input */}
      <div className="space-y-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a comment... (Ctrl+Enter to send)"
          rows={2}
          className="resize-none text-sm"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!body.trim() || sending}
            className="gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </Button>
        </div>
      </div>

      {/* Comments list */}
      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No comments yet. Be the first to comment!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isOwner = currentToken === comment.authorTokenIdentifier;
            return (
              <div
                key={comment._id}
                className="group p-3 rounded-lg bg-muted/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                      {comment.authorName.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {comment.authorName}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  {isOwner && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(comment._id)}
                    >
                      <Trash2 className="w-3 h-3 text-destructive" />
                    </Button>
                  )}
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap pl-8">
                  {comment.body}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
