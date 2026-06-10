import { Card, CardContent } from "@/components/ui/card.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Mail, Shield, User, Pencil, Trash2, Trophy } from "lucide-react";
import { useState } from "react";
import MemberEditDialog from "./member-edit-dialog.tsx";
import MemberDeleteDialog from "./member-delete-dialog.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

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

function getDivisionColor(division: string): string {
  const colors: Record<string, string> = {
    "LP": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    "IPP": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    "SG": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    "LT": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    "GLC": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
    "EVP Internal": "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300",
    "EVP External": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
    "VP External": "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    "VP Internal": "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
    "President": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  };
  return colors[division] ?? "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300";
}

export default function MemberCard({ member }: { member: MemberWithAvatar }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const kpi = useQuery(api.kpi.getMetrics, {});

  const isAdmin = currentUser?.role === "Admin";
  const isOwnProfile = currentUser?._id === member._id;
  const canEdit = isAdmin || isOwnProfile;
  const canDelete = isAdmin && !isOwnProfile;

  const memberStats = kpi?.memberLeaderboard?.find(
    (m: { name: string; pointsEarned: number; points: number }) =>
      m.name === member.name,
  );

  return (
    <>
      <Card className="group hover:shadow-lg hover:shadow-primary/5 hover:border-primary/20 transition-all duration-200">
        <CardContent className="p-6">
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            <Avatar className="w-20 h-20 mb-4 ring-2 ring-border group-hover:ring-primary/30 transition-colors">
              <AvatarImage src={member.avatarUrl ?? undefined} alt={member.name ?? "Member"} />
              <AvatarFallback className="text-lg font-bold bg-primary/10 text-primary">
                {getInitials(member.name)}
              </AvatarFallback>
            </Avatar>

            {/* Name */}
            <h3 className="font-bold text-foreground truncate max-w-full">
              {member.name ?? "Unnamed"}
            </h3>

            {/* Email */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 truncate max-w-full">
              <Mail className="w-3 h-3 shrink-0" />
              <span className="truncate">{member.email ?? "No email"}</span>
            </div>

            {/* Division badge */}
            <div className="mt-3">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getDivisionColor(member.division)}`}
              >
                {member.division}
              </span>
            </div>

            {/* Role badge */}
            <div className="mt-2">
              <Badge variant={member.role === "Admin" ? "default" : "secondary"} className="gap-1">
                {member.role === "Admin" ? (
                  <Shield className="w-3 h-3" />
                ) : (
                  <User className="w-3 h-3" />
                )}
                {member.role}
              </Badge>
            </div>

            {/* Points earned */}
            {memberStats && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
                <Trophy className="w-3 h-3" />
                {memberStats.pointsEarned} pts
                {memberStats.points > memberStats.pointsEarned && (
                  <span className="font-normal opacity-70">
                    / {memberStats.points}
                  </span>
                )}
              </div>
            )}

            {/* Action buttons */}
            {(canEdit || canDelete) && (
              <div className="flex items-center gap-2 mt-4">
                {canEdit && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs gap-1.5 cursor-pointer"
                    onClick={() => setEditOpen(true)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                )}
                {canDelete && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {editOpen && (
        <MemberEditDialog
          member={member}
          isAdmin={isAdmin}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}

      {deleteOpen && (
        <MemberDeleteDialog
          member={member}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      )}
    </>
  );
}
