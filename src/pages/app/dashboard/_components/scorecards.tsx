import {
  CheckCircle2,
  Clock,
  DollarSign,
  FolderKanban,
  AlertTriangle,
  Users,
  ClipboardList,
  FileCheck,
  Trophy,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { cn } from "@/lib/utils.ts";

type ScorecardsData = {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  taskCompletionRate: number;
  totalProjects: number;
  completedProjects: number;
  inProgressProjects: number;
  projectCompletionRate: number;
  totalBudget: number;
  totalRealization: number;
  budgetUtilization: number;
  lpjSubmitted: number;
  lpjRate: number;
  totalMembers: number;
  totalSurveys: number;
  overdueTasks: number;
  totalPoints?: number;
  pointsEarned?: number;
  pointsEarnedRate?: number;
};

type CardItem = {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
};

function formatCurrencyShort(amount: number): string {
  if (amount >= 1_000_000_000) return `Rp${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `Rp${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `Rp${(amount / 1_000).toFixed(0)}K`;
  return `Rp${amount}`;
}

export default function DashboardScorecards({ data }: { data: ScorecardsData }) {
  const cards: CardItem[] = [
    {
      label: "Total Tasks",
      value: data.totalTasks,
      subtitle: `${data.completedTasks} completed`,
      icon: ClipboardList,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      label: "Task Completion",
      value: `${data.taskCompletionRate}%`,
      subtitle: `${data.inProgressTasks} in progress`,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      label: "Projects",
      value: data.totalProjects,
      subtitle: `${data.completedProjects} completed`,
      icon: FolderKanban,
      color: "text-violet-600 dark:text-violet-400",
      bgColor: "bg-violet-100 dark:bg-violet-900/30",
    },
    {
      label: "Total Budget",
      value: formatCurrencyShort(data.totalBudget),
      subtitle: `${data.budgetUtilization}% utilized`,
      icon: DollarSign,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-100 dark:bg-amber-900/30",
    },
    {
      label: "LPJ Submitted",
      value: data.lpjSubmitted,
      subtitle: `${data.lpjRate}% rate`,
      icon: FileCheck,
      color: "text-teal-600 dark:text-teal-400",
      bgColor: "bg-teal-100 dark:bg-teal-900/30",
    },
    {
      label: "Members",
      value: data.totalMembers,
      subtitle: `${data.totalSurveys} surveys`,
      icon: Users,
      color: "text-indigo-600 dark:text-indigo-400",
      bgColor: "bg-indigo-100 dark:bg-indigo-900/30",
    },
    {
      label: "In Progress",
      value: data.inProgressTasks,
      subtitle: `${data.inProgressProjects} projects active`,
      icon: Clock,
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      label: "Overdue",
      value: data.overdueTasks,
      subtitle: data.overdueTasks > 0 ? "Needs attention" : "All on track",
      icon: AlertTriangle,
      color: data.overdueTasks > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400",
      bgColor: data.overdueTasks > 0 ? "bg-red-100 dark:bg-red-900/30" : "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      label: "Points Earned",
      value: data.pointsEarned ?? 0,
      subtitle: `${data.pointsEarned ?? 0} of ${data.totalPoints ?? 0} (${data.pointsEarnedRate ?? 0}%)`,
      icon: Trophy,
      color: "text-yellow-600 dark:text-yellow-400",
      bgColor: "bg-yellow-100 dark:bg-yellow-900/30",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {cards.map((card) => (
        <Card key={card.label} className="py-4">
          <CardContent className="px-4 py-0">
            <div className="flex items-start gap-3">
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", card.bgColor)}>
                <card.icon className={cn("w-4.5 h-4.5", card.color)} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground truncate">{card.label}</p>
                <p className="text-lg font-bold text-foreground leading-tight">{card.value}</p>
                {card.subtitle && (
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{card.subtitle}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
