import { cn } from "@/lib/utils.ts";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import {
  CheckCircle2,
  FolderKanban,
  FileCheck,
  Wallet,
  Users,
  TrendingUp,
  Trophy,
} from "lucide-react";

type Scorecards = {
  totalTasks: number;
  completedTasks: number;
  taskCompletionRate: number;
  totalProjects: number;
  completedProjects: number;
  projectCompletionRate: number;
  lpjSubmitted: number;
  lpjRate: number;
  totalBudget: number;
  totalRealization: number;
  budgetUtilization: number;
  totalAttendees: number;
  totalMembers: number;
  totalPoints?: number;
  pointsEarned?: number;
  pointsEarnedRate?: number;
};

const CARDS = [
  {
    key: "taskCompletion" as const,
    label: "Task Completion",
    icon: CheckCircle2,
    color: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30",
    getValue: (d: Scorecards) => `${formatPercent(d.taskCompletionRate)}%`,
    getSub: (d: Scorecards) => `${d.completedTasks} of ${d.totalTasks} tasks`,
  },
  {
    key: "projectCompletion" as const,
    label: "Project Completion",
    icon: FolderKanban,
    color: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30",
    getValue: (d: Scorecards) => `${formatPercent(d.projectCompletionRate)}%`,
    getSub: (d: Scorecards) => `${d.completedProjects} of ${d.totalProjects} projects`,
  },
  {
    key: "lpjRate" as const,
    label: "LPJ Submission Rate",
    icon: FileCheck,
    color: "text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/30",
    getValue: (d: Scorecards) => `${formatPercent(d.lpjRate)}%`,
    getSub: (d: Scorecards) => `${d.lpjSubmitted} of ${d.totalTasks} submitted`,
  },
  {
    key: "budgetUtil" as const,
    label: "Budget Utilization",
    icon: Wallet,
    color: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30",
    getValue: (d: Scorecards) => `${formatPercent(d.budgetUtilization)}%`,
    getSub: (d: Scorecards) => formatCurrency(d.totalRealization),
  },
  {
    key: "attendees" as const,
    label: "Total Attendees",
    icon: Users,
    color: "text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-900/30",
    getValue: (d: Scorecards) => d.totalAttendees.toLocaleString(),
    getSub: (d: Scorecards) => `Across ${d.totalTasks} activities`,
  },
  {
    key: "members" as const,
    label: "Active Members",
    icon: TrendingUp,
    color: "text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/30",
    getValue: (d: Scorecards) => String(d.totalMembers),
    getSub: () => "Board members",
  },
  {
    key: "points" as const,
    label: "Points Earned",
    icon: Trophy,
    color: "text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30",
    getValue: (d: Scorecards) => String(d.pointsEarned ?? 0),
    getSub: (d: Scorecards) =>
      `${d.pointsEarned ?? 0} of ${d.totalPoints ?? 0} (${formatPercent(d.pointsEarnedRate ?? 0)}%)`,
  },
];

function formatPercent(value: number) {
  if (!Number.isFinite(value)) return "0";
  return String(Math.round(value));
}

export default function KpiScorecards({ data }: { data: Scorecards }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {CARDS.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.key}
            className="p-5 bg-card border border-border/50 rounded-xl flex items-start gap-4"
          >
            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", card.color)}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
              <p className="text-xl font-extrabold text-foreground mt-0.5">{card.getValue(data)}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{card.getSub(data)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
