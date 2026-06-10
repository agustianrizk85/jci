import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useState, useMemo } from "react";
import { Calendar, MapPin } from "lucide-react";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty.tsx";
import MonthNav from "./_components/month-nav.tsx";
import EventCard from "./_components/event-card.tsx";
import { DivisionDot } from "./_components/division-colors.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function RoadmapPage() {
  const projects = useQuery(api.roadmap.getTimeline, {}) as Doc<"projects">[] | undefined;
  const [activeMonth, setActiveMonth] = useState<number | null>(null);
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Compute divisions from data
  const divisions = useMemo(() => {
    if (!projects) return [];
    return Array.from(new Set(projects.map((p) => String(p.division)))).sort();
  }, [projects]);

  // Filter projects
  const filtered = useMemo(() => {
    if (!projects) return [];
    return projects.filter((p) => {
      const matchDivision = divisionFilter === "all" || p.division === divisionFilter;
      const matchStatus = statusFilter === "all" || p.status === statusFilter;
      return matchDivision && matchStatus;
    });
  }, [projects, divisionFilter, statusFilter]);

  // Count events per month (0-11)
  const eventCountByMonth = useMemo(() => {
    const counts = Array.from({ length: 12 }, () => 0);
    for (const p of filtered) {
      const month = new Date(p.startDate).getMonth();
      counts[month] += 1;
    }
    return counts;
  }, [filtered]);

  // Determine which month to show — auto-select first month with events if no explicit selection
  const displayMonth = useMemo(() => {
    if (activeMonth !== null) return activeMonth;
    const firstWithEvents = eventCountByMonth.findIndex((c) => c > 0);
    return firstWithEvents >= 0 ? firstWithEvents : 0;
  }, [activeMonth, eventCountByMonth]);

  // Events for the displayed month
  const monthEvents = useMemo(() => {
    return filtered.filter((p) => new Date(p.startDate).getMonth() === displayMonth);
  }, [filtered, displayMonth]);

  if (projects === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-48 mb-2" />
        <Skeleton className="h-5 w-72 mb-8" />
        <Skeleton className="h-20 w-full rounded-xl mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
            Event Roadmap
          </h1>
          <p className="text-muted-foreground mt-1">
            {filtered.length} events across {new Set(filtered.map((p) => new Date(p.startDate).getMonth())).size} months
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <Select value={divisionFilter} onValueChange={setDivisionFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Divisions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Divisions</SelectItem>
            {divisions.map((d) => (
              <SelectItem key={d} value={d}>
                <span className="flex items-center gap-2">
                  <DivisionDot division={d} />
                  {d}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="planned">Planned</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Month navigation */}
      <div className="mb-8">
        <MonthNav
          year={2026}
          activeMonth={displayMonth}
          eventCountByMonth={eventCountByMonth}
          onSelect={setActiveMonth}
        />
      </div>

      {/* Division legend */}
      <DivisionLegend divisions={divisions} />

      {/* Month section heading */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <MapPin className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h2 className="font-bold text-foreground">
            {MONTH_NAMES[displayMonth]} 2026
          </h2>
          <p className="text-xs text-muted-foreground">
            {monthEvents.length} event{monthEvents.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Timeline */}
      {monthEvents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Calendar /></EmptyMedia>
            <EmptyTitle>No events this month</EmptyTitle>
            <EmptyDescription>
              Try selecting a different month or adjusting your filters
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div>
          {monthEvents.map((project, i) => (
            <EventCard
              key={project._id}
              project={project}
              isLast={i === monthEvents.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DivisionLegend({ divisions }: { divisions: string[] }) {
  if (divisions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      {divisions.map((d) => (
        <span key={d} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <DivisionDot division={d} />
          {d}
        </span>
      ))}
    </div>
  );
}
