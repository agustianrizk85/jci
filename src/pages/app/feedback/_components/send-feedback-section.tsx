import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Send, Search, Check, UserRound } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { Spinner } from "@/components/ui/spinner.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type MemberWithAvatar = Doc<"users"> & { avatarUrl: string | null };

function getInitials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function SendFeedbackSection({
  members,
}: {
  members: MemberWithAvatar[];
}) {
  const sendFeedback = useMutation(api.feedback.send);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);

  const filtered = members.filter(
    (m) =>
      search === "" ||
      (m.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      m.division.toLowerCase().includes(search.toLowerCase()),
  );

  const selectedMember = members.find((m) => m._id === selectedId);

  const handleSend = async () => {
    if (!selectedId || !message.trim()) return;
    setSending(true);
    try {
      await sendFeedback({
        toUserId: selectedId as Doc<"users">["_id"],
        message: message.trim(),
      });
      toast.success("Feedback sent anonymously!");
      setMessage("");
      setSelectedId(null);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message: msg } = error.data as { code: string; message: string };
        toast.error(msg);
      } else {
        toast.error("Failed to send feedback");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Select member */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Step 1: Choose a member</CardTitle>
          <CardDescription>Select who you want to give feedback to</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or division..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
            {filtered.map((member) => {
              const isSelected = selectedId === member._id;
              return (
                <button
                  key={member._id}
                  onClick={() => setSelectedId(isSelected ? null : member._id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all cursor-pointer",
                    isSelected
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-border hover:border-primary/30 hover:bg-muted/50",
                  )}
                >
                  <div className="relative">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={member.avatarUrl ?? undefined} />
                      <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                        {getInitials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                    {isSelected && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                  <span className="text-xs font-medium truncate max-w-full">
                    {member.name ?? "Unnamed"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {member.division}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="col-span-full text-center text-sm text-muted-foreground py-4">
                No members found
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Write message */}
      <Card className={cn(!selectedMember && "opacity-50 pointer-events-none")}>
        <CardHeader>
          <CardTitle className="text-base">Step 2: Write your feedback</CardTitle>
          <CardDescription>
            {selectedMember ? (
              <span className="flex items-center gap-1.5">
                Sending to <strong>{selectedMember.name}</strong> — your identity will be hidden
              </span>
            ) : (
              "Select a member first"
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feedback-message">Your suggestion or feedback</Label>
            <Textarea
              id="feedback-message"
              placeholder="Share constructive suggestions, appreciation, or areas for improvement..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              maxLength={2000}
            />
            <p className="text-xs text-muted-foreground text-right">
              {message.length}/2000
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2 flex-1">
              <UserRound className="w-4 h-4 shrink-0" />
              Your identity will remain completely anonymous
            </div>
            <Button
              onClick={handleSend}
              disabled={!selectedId || !message.trim() || sending}
              className="gap-2 cursor-pointer"
            >
              {sending ? <Spinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              Send
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
