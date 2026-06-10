import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

type DivisionData = {
  name: string;
  total: number;
  completed: number;
  completionRate: number;
  budget: number;
  realization: number;
  attendees: number;
  points: number;
  pointsEarned: number;
  pointsRate: number;
};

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

export default function DivisionPerformance({ data }: { data: DivisionData[] }) {
  if (data.length === 0) return null;

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5">
      <h3 className="font-bold text-foreground mb-1">Division Performance</h3>
      <p className="text-xs text-muted-foreground mb-5">
        Tasks &amp; points earned by division
      </p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4} barCategoryGap="20%">
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={-15}
              textAnchor="end"
              height={50}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
            <Bar dataKey="total" name="Total Tasks" fill="oklch(0.546 0.245 262.881)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="completed" name="Completed" fill="oklch(0.765 0.177 163.223)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="pointsEarned" name="Points Earned" fill="oklch(0.795 0.184 86)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
