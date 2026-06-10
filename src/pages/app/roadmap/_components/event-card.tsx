import { DivisionBadge, getDivisionColor } from "./division-colors.tsx";
import { StatusBadge, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { projectToCalendarUrl } from "@/pages/app/_components/google-calendar.ts";
import { cn, toDateInputValue } from "@/lib/utils.ts";
import { CalendarDays, CalendarPlus, User } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type EventCardProps = {
  project: Doc<"projects">;
  isLast: boolean;
};

export default function EventCard({ project, isLast }: EventCardProps) {
  const color = getDivisionColor(project.division);
  const startDate = new Date(project.startDate);
  const isSingleDay =
    toDateInputValue(project.startDate) === toDateInputValue(project.endDate);

  const dayNum = startDate.getDate();
  const dayName = startDate.toLocaleDateString("en-US", { weekday: "short" });

  const calendarUrl = projectToCalendarUrl(project);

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
          <div className="flex items-center gap-2">
            <a href={calendarUrl} target="_blank" rel="noopener noreferrer" title="Add to Google Calendar">
              <Button size="icon-sm" variant="ghost" className="h-6 w-6">
                <CalendarPlus className="w-3.5 h-3.5 text-primary" />
              </Button>
            </a>
            <StatusBadge status={project.status} type="project" />
          </div>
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
