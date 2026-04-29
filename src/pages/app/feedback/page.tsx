import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { MessageSquare, Send, Inbox } from "lucide-react";
import SendFeedbackSection from "./_components/send-feedback-section.tsx";
import ReceivedFeedbackSection from "./_components/received-feedback-section.tsx";
import SentFeedbackSection from "./_components/sent-feedback-section.tsx";

export default function FeedbackPage() {
  const members = useQuery(api.members.listAll, {});
  const received = useQuery(api.feedback.listReceived, {});
  const sent = useQuery(api.feedback.listSent, {});
  const currentUser = useQuery(api.users.getCurrentUser, {});

  if (
    members === undefined ||
    received === undefined ||
    sent === undefined ||
    currentUser === undefined
  ) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-64 mb-2" />
        <Skeleton className="h-5 w-80 mb-8" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // Exclude current user from send list
  const otherMembers = members.filter((m) => currentUser && m._id !== currentUser._id);

  const receivedCount = received.length;
  const unreadCount = received.filter((f) => !f.reply).length;

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-3">
          <MessageSquare className="w-7 h-7 text-primary" />
          Anonymous Feedback
        </h1>
        <p className="text-muted-foreground mt-1">
          Give constructive suggestions anonymously. Recipients can reply without knowing who sent it.
        </p>
      </div>

      <Tabs defaultValue="send" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="send" className="gap-2 cursor-pointer">
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Give Feedback</span>
            <span className="sm:hidden">Give</span>
          </TabsTrigger>
          <TabsTrigger value="received" className="gap-2 cursor-pointer">
            <Inbox className="w-4 h-4" />
            <span className="hidden sm:inline">Received</span>
            <span className="sm:hidden">Inbox</span>
            {unreadCount > 0 && (
              <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="sent" className="gap-2 cursor-pointer">
            <Send className="w-4 h-4 rotate-180" />
            <span className="hidden sm:inline">Sent</span>
            <span className="sm:hidden">Sent</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="send">
          <SendFeedbackSection members={otherMembers} />
        </TabsContent>

        <TabsContent value="received">
          <ReceivedFeedbackSection feedback={received} />
        </TabsContent>

        <TabsContent value="sent">
          <SentFeedbackSection feedback={sent} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
