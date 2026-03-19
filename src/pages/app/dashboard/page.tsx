import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Shield } from "lucide-react";
import DashboardScorecards from "./_components/scorecards.tsx";
import UpcomingDeadlines from "./_components/upcoming-deadlines.tsx";
import ActiveProjects from "./_components/active-projects.tsx";
import StatusCharts from "./_components/status-charts.tsx";
import DivisionOverview from "./_components/division-overview.tsx";
import RecentActivity from "./_components/recent-activity.tsx";
import QuickNavigation from "./_components/quick-navigation.tsx";

export default function DashboardPage() {
  const data = useQuery(api.dashboard.getOverview, {});

  if (!data) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-foreground tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            JCI Jakarta Tracker — {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })} Overview
          </p>
        </div>
      </div>

      {/* Quick Navigation */}
      <QuickNavigation />

      {/* Scorecards */}
      <DashboardScorecards data={data.scorecards} />

      {/* Status charts */}
      <StatusCharts
        taskBreakdown={data.taskStatusBreakdown}
        projectBreakdown={data.projectStatusBreakdown}
      />

      {/* Upcoming + Active side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <UpcomingDeadlines tasks={data.upcomingTasks} />
        <ActiveProjects projects={data.upcomingProjects} />
      </div>

      {/* Division overview */}
      <DivisionOverview divisions={data.divisionWorkload} />

      {/* Recent Activity */}
      <RecentActivity tasks={data.recentTasks} />
    </div>
  );
}
