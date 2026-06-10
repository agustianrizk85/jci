import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import { useMemo, useState } from "react";
import KpiScorecards from "./_components/kpi-scorecards.tsx";
import DivisionPerformance from "./_components/division-performance.tsx";
import PriorityBreakdown from "./_components/priority-breakdown.tsx";
import MonthlyTrend from "./_components/monthly-trend.tsx";
import MemberLeaderboard from "./_components/member-leaderboard.tsx";
import KpiDriveDocs from "./_components/kpi-drive-docs.tsx";

type Period = {
  _id: string;
  name: string;
  year: number;
  isActive: boolean;
  isArchived: boolean;
};

const ALL_PERIODS = "__all__";

export default function KpiPage() {
  const periods = useQuery(api.periods.listAll, {}) as Period[] | undefined;
  const [selected, setSelected] = useState<string | null>(null);

  // Default to active period once it loads.
  const effectivePeriodId = useMemo(() => {
    if (selected !== null) return selected;
    const active = periods?.find((p) => p.isActive && !p.isArchived);
    return active?._id ?? null;
  }, [periods, selected]);

  const metrics = useQuery(api.kpi.getMetrics, {
    periodId: effectivePeriodId === ALL_PERIODS ? null : effectivePeriodId,
  });

  const sortedPeriods = useMemo(
    () =>
      (periods ?? []).slice().sort(
        (a, b) => Number(b.year ?? 0) - Number(a.year ?? 0),
      ),
    [periods],
  );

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

  const activePeriod = sortedPeriods.find((p) => p._id === effectivePeriodId);

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
            KPI Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            {activePeriod
              ? `Performance metrics — ${activePeriod.name}${activePeriod.isActive ? " (aktif)" : ""}`
              : effectivePeriodId === ALL_PERIODS
                ? "Akumulasi semua periode"
                : "Performance metrics"}
          </p>
        </div>

        <div className="min-w-[220px]">
          <Select
            value={effectivePeriodId ?? ALL_PERIODS}
            onValueChange={(v) => setSelected(v)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_PERIODS}>Semua periode</SelectItem>
              {sortedPeriods.map((p) => (
                <SelectItem key={p._id} value={p._id}>
                  {p.name} ({p.year})
                  {p.isActive ? " · aktif" : p.isArchived ? " · arsip" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mb-8">
        <KpiScorecards data={metrics.scorecards} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <DivisionPerformance data={metrics.byDivision} />
        </div>
        <div>
          <PriorityBreakdown data={metrics.priorityCounts} />
        </div>
      </div>

      <div className="mb-8">
        <MonthlyTrend data={metrics.monthlyActivity} />
      </div>

      <div className="mb-8">
        <MemberLeaderboard data={metrics.memberLeaderboard} />
      </div>

      {/* Dokumen KPI JCI Jakarta dari Google Drive */}
      <KpiDriveDocs />
    </div>
  );
}
