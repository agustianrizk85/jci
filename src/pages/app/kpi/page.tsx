import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import KpiScorecards from "./_components/kpi-scorecards.tsx";
import DivisionPerformance from "./_components/division-performance.tsx";
import PriorityBreakdown from "./_components/priority-breakdown.tsx";
import MonthlyTrend from "./_components/monthly-trend.tsx";
import MemberLeaderboard from "./_components/member-leaderboard.tsx";

export default function KpiPage() {
  const metrics = useQuery(api.kpi.getMetrics, {});

  if (metrics === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-56 mb-2" />
        <Skeleton className="h-5 w-80 mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl mb-6" />
        <Skeleton className="h-60 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
          KPI Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Performance metrics for JCI Jakarta 2026 term
        </p>
      </div>

      {/* Scorecards */}
      <div className="mb-8">
        <KpiScorecards data={metrics.scorecards} />
      </div>

      {/* Charts row: Division performance + Priority breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <DivisionPerformance data={metrics.byDivision} />
        </div>
        <div>
          <PriorityBreakdown data={metrics.priorityCounts} />
        </div>
      </div>

      {/* Monthly trend */}
      <div className="mb-8">
        <MonthlyTrend data={metrics.monthlyActivity} />
      </div>

      {/* Member leaderboard */}
      <MemberLeaderboard data={metrics.memberLeaderboard} />
    </div>
  );
}
