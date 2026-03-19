import {
  Users,
  FolderKanban,
  ClipboardList,
  DollarSign,
  Calendar,
  BarChart3,
  Mail,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { cn } from "@/lib/utils.ts";

const QUICK_LINKS = [
  { label: "Members", icon: Users, path: "/app/members", color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/30" },
  { label: "Projects", icon: FolderKanban, path: "/app/projects", color: "text-violet-500", bg: "bg-violet-100 dark:bg-violet-900/30" },
  { label: "Tasks", icon: ClipboardList, path: "/app/tasks", color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
  { label: "Financials", icon: DollarSign, path: "/app/financials", color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30" },
  { label: "Roadmap", icon: Calendar, path: "/app/roadmap", color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
  { label: "KPI", icon: BarChart3, path: "/app/kpi", color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/30" },
  { label: "Reports", icon: Mail, path: "/app/reports", color: "text-teal-500", bg: "bg-teal-100 dark:bg-teal-900/30" },
];

export default function QuickNavigation() {
  const navigate = useNavigate();

  return (
    <Card>
      <CardContent className="px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_LINKS.map((link) => (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium",
                "bg-muted/50 hover:bg-muted transition-colors",
              )}
            >
              <div className={cn("w-7 h-7 rounded-md flex items-center justify-center", link.bg)}>
                <link.icon className={cn("w-3.5 h-3.5", link.color)} />
              </div>
              {link.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
