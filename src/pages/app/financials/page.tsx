import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import FinancialKpis from "./_components/financial-kpis.tsx";
import DivisionChart from "./_components/division-chart.tsx";
import ProjectChart from "./_components/project-chart.tsx";
import LpjTable from "./_components/lpj-table.tsx";
import UtilizationGauge from "./_components/utilization-gauge.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";

export default function FinancialsPage() {
  const summary = useQuery(api.financials.getSummary, {});

  if (summary === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-56 mb-2" />
        <Skeleton className="h-5 w-80 mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
          Financial Management
        </h1>
        <p className="text-muted-foreground mt-1">
          RAB (Budget Plan) & LPJ (Accountability Report) overview
        </p>
      </div>

      {/* KPI cards */}
      <div className="mb-8">
        <FinancialKpis data={summary} />
      </div>

      {/* Charts row: Gauge + Division breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <div className="lg:col-span-1">
          <UtilizationGauge
            budget={summary.totalBudget}
            realization={summary.totalRealization}
          />
        </div>
        <div className="lg:col-span-3">
          <Tabs defaultValue="division" className="w-full">
            <TabsList>
              <TabsTrigger value="division">By Division</TabsTrigger>
              <TabsTrigger value="project">By Project</TabsTrigger>
            </TabsList>
            <TabsContent value="division" className="mt-4">
              <DivisionChart data={summary.byDivision} />
            </TabsContent>
            <TabsContent value="project" className="mt-4">
              <ProjectChart data={summary.byProject} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* LPJ Tracking table */}
      <LpjTable data={summary.lpjDetails} />
    </div>
  );
}
