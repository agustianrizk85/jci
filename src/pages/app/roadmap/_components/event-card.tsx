import { DivisionBadge, getDivisionColor } from "./division-colors.tsx";
import { StatusBadge, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { cn } from "@/lib/utils.ts";
import { CalendarDays, User } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type EventCardProps = {
  project: Doc<"projects">;
  isLast: boolean;
};

export default function EventCard({ project, isLast }: EventCardProps) {
  const color = getDivisionColor(project.division);
  const startDate = new Date(project.startDate);
  const endDate = new Date(project.endDate);
  const isSingleDay = project.startDate.split("T")[0] === project.endDate.split("T")[0];

  const dayNum = startDate.getDate();
  const dayName = startDate.toLocaleDateString("en-US", { weekday: "short" });

  return (
    <div className="flex gap-4">
      {/* Date column + timeline connector */}
      <div className="flex flex-col items-center w-14 shrink-0">
        <div className={cn("w-12 h-12 rounded-xl flex flex-col items-center justify-center border", color.bg, color.border)}>
          <span className={cn("text-lg font-extrabold leading-none", color.text)}>{dayNum}</span>
          <span className={cn("text-[9px] font-semibold uppercase", color.text)}>{dayName}</span>
        </div>
        {!isLast && (
          <div className="w-0.5 flex-1 bg-border/60 mt-2" />
        )}
      </div>

      {/* Event card */}
      <div className={cn("flex-1 mb-6 p-4 rounded-xl border transition-colors hover:shadow-sm", color.bg, color.border)}>
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <h4 className="font-bold text-foreground text-sm leading-snug">{project.name}</h4>
          <StatusBadge status={project.status} type="project" />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <User className="w-3 h-3" />
            {project.ownerName}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays className="w-3 h-3" />
            {isSingleDay
              ? formatDate(project.startDate)
              : `${formatDate(project.startDate)} - ${formatDate(project.endDate)}`}
          </span>
        </div>

        <div className="mt-2">
          <DivisionBadge division={project.division} />
        </div>
      </div>
    </div>
  );
}
