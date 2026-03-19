import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";

type ProjectData = {
  name: string;
  budget: number;
  realization: number;
  taskCount: number;
};

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload) return null;
  return (
    <div className="bg-popover text-popover-foreground border border-border rounded-lg px-4 py-3 shadow-lg">
      <p className="font-semibold text-sm mb-2">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-xs flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function ProjectChart({ data }: { data: ProjectData[] }) {
  if (data.length === 0) return null;

  // Only show projects that have budget data
  const filtered = data.filter((p) => p.budget > 0 || p.realization > 0);
  if (filtered.length === 0) return null;

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5">
      <h3 className="font-bold text-foreground mb-1">Budget vs Realization by Project</h3>
      <p className="text-xs text-muted-foreground mb-5">Financial performance across all projects</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filtered} barGap={4} barCategoryGap="20%">
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={-20}
              textAnchor="end"
              height={60}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v).replace("Rp", "")}
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              width={80}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            />
            <Bar dataKey="budget" name="Budget (RAB)" fill="oklch(0.546 0.245 262.881)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="realization" name="Realization (LPJ)" fill="oklch(0.765 0.177 163.223)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
