import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { TrendingUp, TrendingDown, Wallet, FileCheck, AlertCircle, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils.ts";

type KpiCardProps = {
  label: string;
  value: string;
  subLabel?: string;
  icon: "budget" | "realization" | "utilization" | "lpj-done" | "lpj-pending" | "tasks";
  trend?: "up" | "down" | "neutral";
};

const ICON_MAP = {
  budget: Wallet,
  realization: TrendingUp,
  utilization: BarChart3,
  "lpj-done": FileCheck,
  "lpj-pending": AlertCircle,
  tasks: TrendingDown,
};

const COLOR_MAP = {
  budget: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30",
  realization: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30",
  utilization: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30",
  "lpj-done": "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30",
  "lpj-pending": "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30",
  tasks: "text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30",
};

function KpiCard({ label, value, subLabel, icon }: KpiCardProps) {
  const Icon = ICON_MAP[icon];
  return (
    <div className="p-5 bg-card border border-border/50 rounded-xl flex items-start gap-4">
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", COLOR_MAP[icon])}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-lg font-bold text-foreground mt-0.5 truncate">{value}</p>
        {subLabel && <p className="text-xs text-muted-foreground mt-0.5">{subLabel}</p>}
      </div>
    </div>
  );
}

type SummaryData = {
  totalBudget: number;
  totalRealization: number;
  totalTasks: number;
  totalProjects: number;
  lpjSubmittedCount: number;
  lpjPendingCount: number;
};

export default function FinancialKpis({ data }: { data: SummaryData }) {
  const utilization = data.totalBudget > 0 ? (data.totalRealization / data.totalBudget) * 100 : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <KpiCard
        label="Total Budget (RAB)"
        value={formatCurrency(data.totalBudget)}
        subLabel={`Across ${data.totalProjects} projects`}
        icon="budget"
      />
      <KpiCard
        label="Total Realization (LPJ)"
        value={formatCurrency(data.totalRealization)}
        subLabel={`From ${data.totalTasks} tasks`}
        icon="realization"
      />
      <KpiCard
        label="Budget Utilization"
        value={`${utilization.toFixed(1)}%`}
        subLabel={utilization > 100 ? "Over budget" : utilization > 80 ? "On track" : "Under-utilized"}
        icon="utilization"
      />
      <KpiCard
        label="LPJ Submitted"
        value={String(data.lpjSubmittedCount)}
        subLabel={`of ${data.totalTasks} tasks`}
        icon="lpj-done"
      />
      <KpiCard
        label="LPJ Pending"
        value={String(data.lpjPendingCount)}
        subLabel="Completed tasks without LPJ"
        icon="lpj-pending"
      />
      <KpiCard
        label="Remaining Budget"
        value={formatCurrency(Math.max(0, data.totalBudget - data.totalRealization))}
        subLabel="Available to allocate"
        icon="tasks"
      />
    </div>
  );
}
