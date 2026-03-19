import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

type MonthData = {
  month: number;
  tasks: number;
  completed: number;
  budget: number;
  realization: number;
};

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload) return null;
  return (
    <div className="bg-popover text-popover-foreground border border-border rounded-lg px-4 py-3 shadow-lg">
      <p className="font-semibold text-sm mb-2">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-xs flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export default function MonthlyTrend({ data }: { data: MonthData[] }) {
  // Only show months that have data + 1 month buffer
  let lastWithData = 0;
  for (let i = data.length - 1; i >= 0; i--) {
    if (data[i].tasks > 0) { lastWithData = i; break; }
  }
  const sliceEnd = Math.min(lastWithData + 2, 12);
  const chartData = data.slice(0, Math.max(sliceEnd, 3)).map((m) => ({
    ...m,
    name: MONTH_LABELS[m.month],
  }));

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5">
      <h3 className="font-bold text-foreground mb-1">Monthly Activity Trend</h3>
      <p className="text-xs text-muted-foreground mb-5">Tasks and completions across 2026</p>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="gradTasks" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.546 0.245 262.881)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.546 0.245 262.881)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.765 0.177 163.223)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.765 0.177 163.223)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="tasks"
              name="Total Tasks"
              stroke="oklch(0.546 0.245 262.881)"
              fill="url(#gradTasks)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke="oklch(0.765 0.177 163.223)"
              fill="url(#gradCompleted)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
