import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Inbox, MessageSquareReply, Check, Clock } from "lucide-react";
import { format } from "date-fns";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type ReceivedFeedback = {
  _id: Id<"anonymousFeedback">;
  message: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
};

export default function ReceivedFeedbackSection({
  feedback,
}: {
  feedback: ReceivedFeedback[];
}) {
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const replyMutation = useMutation(api.feedback.reply);

  const handleReply = async (feedbackId: Id<"anonymousFeedback">) => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await replyMutation({ feedbackId, reply: replyText.trim() });
      toast.success("Reply sent! Only the sender can see it.");
      setReplyText("");
      setReplyingId(null);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to send reply");
      }
    } finally {
      setSending(false);
    }
  };

  if (feedback.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>No feedback received yet</EmptyTitle>
          <EmptyDescription>
            When someone sends you anonymous feedback, it will appear here
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {feedback.length} feedback received — senders are anonymous
      </p>
      {feedback.map((item) => {
        const isReplying = replyingId === item._id;
        const hasReplied = !!item.reply;
        return (
          <Card key={item._id}>
            <CardContent className="p-5 space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="gap-1.5 text-xs">
                  <Clock className="w-3 h-3" />
                  {format(new Date(item.createdAt), "d MMM yyyy, HH:mm")}
                </Badge>
                {hasReplied ? (
                  <Badge className="gap-1 text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                    <Check className="w-3 h-3" />
                    Replied
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1 text-xs">
                    New
                  </Badge>
                )}
              </div>

              {/* Message */}
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                  {item.message}
                </p>
              </div>

              {/* Existing reply */}
              {hasReplied && (
                <div className="ml-4 border-l-2 border-primary/30 pl-4">
                  <p className="text-xs text-muted-foreground mb-1">Your reply:</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">
                    {item.reply}
                  </p>
                  {item.repliedAt && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(item.repliedAt), "d MMM yyyy, HH:mm")}
                    </p>
                  )}
                </div>
              )}

              {/* Reply action */}
              {!hasReplied && !isReplying && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="gap-1.5 cursor-pointer"
                  onClick={() => {
                    setReplyingId(item._id);
                    setReplyText("");
                  }}
                >
                  <MessageSquareReply className="w-3.5 h-3.5" />
                  Reply
                </Button>
              )}

              {/* Reply form */}
              {isReplying && (
                <div className="space-y-3 ml-4 border-l-2 border-primary/30 pl-4">
                  <Textarea
                    placeholder="Write your reply... Only the sender can see this."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={3}
                    maxLength={2000}
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      className="gap-1.5 cursor-pointer"
                      disabled={!replyText.trim() || sending}
                      onClick={() => handleReply(item._id)}
                    >
                      {sending ? (
                        <Spinner className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquareReply className="w-3.5 h-3.5" />
                      )}
                      Send Reply
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="cursor-pointer"
                      onClick={() => setReplyingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
