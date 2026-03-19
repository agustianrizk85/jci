import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Building2 } from "lucide-react";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";

type DivisionItem = {
  name: string;
  tasks: number;
  completed: number;
  completionRate: number;
  budget: number;
  realization: number;
};

export default function DivisionOverview({ divisions }: { divisions: DivisionItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Division Workload
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        {divisions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No division data</p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={divisions} layout="vertical" margin={{ left: 10, right: 10 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  width={100}
                />
                <Tooltip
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
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[0, 4, 4, 0]} />
                <Bar dataKey="tasks" name="Total Tasks" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>

            {/* Summary table */}
            <div className="mt-4 rounded-lg border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Division</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Rate</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Budget</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Realized</th>
                  </tr>
                </thead>
                <tbody>
                  {divisions.map((d) => (
                    <tr key={d.name} className="border-t border-border">
                      <td className="py-2 px-3 font-medium text-foreground">{d.name}</td>
                      <td className="text-right py-2 px-3">
                        <span className={d.completionRate >= 50 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>
                          {d.completionRate}%
                        </span>
                      </td>
                      <td className="text-right py-2 px-3 text-muted-foreground">{formatCurrency(d.budget)}</td>
                      <td className="text-right py-2 px-3 text-muted-foreground">{formatCurrency(d.realization)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
