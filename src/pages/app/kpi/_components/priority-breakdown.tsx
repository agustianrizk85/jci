import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

type PriorityCounts = {
  high: number;
  medium: number;
  low: number;
};

const COLORS = {
  high: "oklch(0.577 0.245 27.325)",
  medium: "oklch(0.769 0.188 70.08)",
  low: "oklch(0.554 0.046 257.417)",
};

const LABELS: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

function CustomTooltip({ active, payload }: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload: { fill: string } }>;
}) {
  if (!active || !payload?.[0]) return null;
  const entry = payload[0];
  return (
    <div className="bg-popover text-popover-foreground border border-border rounded-lg px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.payload.fill }} />
        {LABELS[entry.name] ?? entry.name}: {entry.value}
      </p>
    </div>
  );
}

export default function PriorityBreakdown({ data }: { data: PriorityCounts }) {
  const total = data.high + data.medium + data.low;
  if (total === 0) return null;

  const chartData = [
    { name: "high", value: data.high, fill: COLORS.high },
    { name: "medium", value: data.medium, fill: COLORS.medium },
    { name: "low", value: data.low, fill: COLORS.low },
  ].filter((d) => d.value > 0);

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5">
      <h3 className="font-bold text-foreground mb-1">Priority Breakdown</h3>
      <p className="text-xs text-muted-foreground mb-4">Task distribution by priority</p>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={75}
              dataKey="value"
              stroke="none"
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-5 mt-2">
        {chartData.map((entry) => (
          <span key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.fill }} />
            {LABELS[entry.name]} ({entry.value})
          </span>
        ))}
      </div>
    </div>
  );
}
