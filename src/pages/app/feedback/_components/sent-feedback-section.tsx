import { Card, CardContent } from "@/components/ui/card.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty.tsx";
import { Send, Clock, MessageSquareReply, Check } from "lucide-react";
import { format } from "date-fns";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type SentFeedback = {
  _id: Id<"anonymousFeedback">;
  recipientName: string;
  message: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
};

export default function SentFeedbackSection({
  feedback,
}: {
  feedback: SentFeedback[];
}) {
  if (feedback.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Send />
          </EmptyMedia>
          <EmptyTitle>No feedback sent yet</EmptyTitle>
          <EmptyDescription>
            Send anonymous feedback to help your fellow members grow
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {feedback.length} feedback sent — recipients cannot see your identity
      </p>
      {feedback.map((item) => {
        const hasReply = !!item.reply;
        return (
          <Card key={item._id}>
            <CardContent className="p-5 space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    To: {item.recipientName}
                  </span>
                  <Badge variant="secondary" className="gap-1.5 text-xs">
                    <Clock className="w-3 h-3" />
                    {format(new Date(item.createdAt), "d MMM yyyy, HH:mm")}
                  </Badge>
                </div>
                {hasReply ? (
                  <Badge className="gap-1 text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                    <MessageSquareReply className="w-3 h-3" />
                    Replied
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1 text-xs">
                    <Clock className="w-3 h-3" />
                    Awaiting reply
                  </Badge>
                )}
              </div>

              {/* Your message */}
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                  {item.message}
                </p>
              </div>

              {/* Their reply */}
              {hasReply && (
                <div className="ml-4 border-l-2 border-green-500/30 pl-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Check className="w-3 h-3 text-green-600 dark:text-green-400" />
                    <p className="text-xs text-muted-foreground">
                      Reply from {item.recipientName}:
                    </p>
                  </div>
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
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
