import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Users, FolderKanban, ClipboardList, MessageSquare, FileText, Newspaper } from "lucide-react";

type TableCounts = {
  users: number;
  projects: number;
  tasks: number;
  surveys: number;
  newsletters: number;
  comments: number;
};

type RoleBreakdown = {
  admin: number;
  user: number;
};

const TABLE_ITEMS = [
  { key: "users" as const, label: "Members", icon: Users, color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/30" },
  { key: "projects" as const, label: "Projects", icon: FolderKanban, color: "text-violet-500", bg: "bg-violet-100 dark:bg-violet-900/30" },
  { key: "tasks" as const, label: "Tasks", icon: ClipboardList, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
  { key: "comments" as const, label: "Comments", icon: MessageSquare, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
  { key: "surveys" as const, label: "Surveys", icon: FileText, color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30" },
  { key: "newsletters" as const, label: "Newsletters", icon: Newspaper, color: "text-teal-500", bg: "bg-teal-100 dark:bg-teal-900/30" },
];

export default function DataOverview({
  counts,
  roleBreakdown,
}: {
  counts: TableCounts;
  roleBreakdown: RoleBreakdown;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Data Overview</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {TABLE_ITEMS.map((item) => (
            <div key={item.key} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.bg}`}>
                <item.icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground leading-tight">{counts[item.key]}</p>
                <p className="text-[11px] text-muted-foreground">{item.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-4 p-3 rounded-lg bg-muted/40">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary" />
            <span className="text-sm text-foreground font-medium">{roleBreakdown.admin} Admin{roleBreakdown.admin !== 1 ? "s" : ""}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground/40" />
            <span className="text-sm text-foreground font-medium">{roleBreakdown.user} User{roleBreakdown.user !== 1 ? "s" : ""}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
