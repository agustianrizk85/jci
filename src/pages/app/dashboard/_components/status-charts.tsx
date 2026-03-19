import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { ListChecks, FolderKanban } from "lucide-react";

type TaskBreakdown = {
  complete: number;
  in_progress: number;
  pending: number;
  cancelled: number;
};

type ProjectBreakdown = {
  completed: number;
  in_progress: number;
  planned: number;
  cancelled: number;
};

const TASK_COLORS: Record<string, string> = {
  Complete: "#10b981",
  "In Progress": "#f59e0b",
  Pending: "#94a3b8",
  Cancelled: "#ef4444",
};

const PROJECT_COLORS: Record<string, string> = {
  Completed: "#10b981",
  "In Progress": "#f59e0b",
  Planned: "#3b82f6",
  Cancelled: "#ef4444",
};

function MiniPie({
  data,
  colors,
  title,
  icon: Icon,
}: {
  data: { name: string; value: number }[];
  colors: Record<string, string>;
  title: string;
  icon: React.ElementType;
}) {
  const filtered = data.filter((d) => d.value > 0);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={filtered}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {filtered.map((entry) => (
                  <Cell key={entry.name} fill={colors[entry.name] ?? "#94a3b8"} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [value, "Count"]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  fontSize: "12px",
                }}
              />
              <Legend
                formatter={(value: string) => (
                  <span className="text-[11px] text-muted-foreground">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default function StatusCharts({
  taskBreakdown,
  projectBreakdown,
}: {
  taskBreakdown: TaskBreakdown;
  projectBreakdown: ProjectBreakdown;
}) {
  const taskData = [
    { name: "Complete", value: taskBreakdown.complete },
    { name: "In Progress", value: taskBreakdown.in_progress },
    { name: "Pending", value: taskBreakdown.pending },
    { name: "Cancelled", value: taskBreakdown.cancelled },
  ];

  const projectData = [
    { name: "Completed", value: projectBreakdown.completed },
    { name: "In Progress", value: projectBreakdown.in_progress },
    { name: "Planned", value: projectBreakdown.planned },
    { name: "Cancelled", value: projectBreakdown.cancelled },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <MiniPie data={taskData} colors={TASK_COLORS} title="Tasks by Status" icon={ListChecks} />
      <MiniPie data={projectData} colors={PROJECT_COLORS} title="Projects by Status" icon={FolderKanban} />
    </div>
  );
}
