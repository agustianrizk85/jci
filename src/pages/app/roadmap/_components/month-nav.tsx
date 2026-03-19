import { cn } from "@/lib/utils.ts";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type MonthNavProps = {
  year: number;
  activeMonth: number; // 0-indexed
  eventCountByMonth: number[]; // 12-length array
  onSelect: (month: number) => void;
};

export default function MonthNav({ year, activeMonth, eventCountByMonth, onSelect }: MonthNavProps) {
  return (
    <div className="bg-card border border-border/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-foreground text-sm">{year} Timeline</h3>
        <span className="text-xs text-muted-foreground">
          {eventCountByMonth.reduce((a, b) => a + b, 0)} total events
        </span>
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
        {MONTHS.map((label, i) => {
          const count = eventCountByMonth[i] ?? 0;
          const isActive = i === activeMonth;
          const hasEvents = count > 0;
          return (
            <button
              key={label}
              onClick={() => onSelect(i)}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg text-xs font-medium transition-all",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : hasEvents
                    ? "bg-muted/80 text-foreground hover:bg-muted"
                    : "text-muted-foreground/50 hover:bg-muted/50",
              )}
            >
              <span className="font-semibold">{label}</span>
              {hasEvents && (
                <span
                  className={cn(
                    "text-[9px] leading-none font-bold",
                    isActive ? "text-primary-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              )}
              {!hasEvents && (
                <span className="text-[9px] leading-none">-</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
