import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";

type UtilizationGaugeProps = {
  budget: number;
  realization: number;
};

export default function UtilizationGauge({ budget, realization }: UtilizationGaugeProps) {
  const utilization = budget > 0 ? Math.min((realization / budget) * 100, 120) : 0;
  const remaining = Math.max(0, 100 - utilization);

  const data = [
    { name: "Used", value: Math.min(utilization, 100) },
    { name: "Remaining", value: remaining },
  ];

  // Color based on utilization level
  const getColor = (pct: number) => {
    if (pct > 100) return "oklch(0.577 0.245 27.325)"; // red - over budget
    if (pct > 80) return "oklch(0.769 0.188 70.08)"; // amber - approaching limit
    return "oklch(0.765 0.177 163.223)"; // green - healthy
  };

  const color = getColor(utilization);

  return (
    <div className="bg-card border border-border/50 rounded-xl p-5 flex flex-col items-center">
      <h3 className="font-bold text-foreground mb-1 self-start">Overall Utilization</h3>
      <p className="text-xs text-muted-foreground mb-4 self-start">Budget consumption rate</p>

      <div className="relative w-40 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={65}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={color} />
              <Cell fill="var(--color-muted)" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-foreground">
            {utilization.toFixed(0)}%
          </span>
          <span className="text-[10px] text-muted-foreground font-medium">utilized</span>
        </div>
      </div>

      <div className="w-full mt-4 space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Budget</span>
          <span className="font-mono font-semibold text-foreground">{formatCurrency(budget)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Realized</span>
          <span className="font-mono font-semibold text-foreground">{formatCurrency(realization)}</span>
        </div>
        <div className="h-px bg-border/50" />
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Balance</span>
          <span className="font-mono font-bold text-foreground">{formatCurrency(budget - realization)}</span>
        </div>
      </div>
    </div>
  );
}
