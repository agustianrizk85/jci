import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { StatusBadge, formatCurrency, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { CheckCircle2, Clock, Search } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { Input } from "@/components/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useState } from "react";

type LpjItem = {
  _id: string;
  taskCode: string;
  title: string;
  projectName: string;
  division: string;
  picName: string;
  budget: number;
  budgetRealization: number;
  status: string;
  lpjSubmitted: boolean;
  lpjSubmittedDate?: string;
};

export default function LpjTable({ data }: { data: LpjItem[] }) {
  const [search, setSearch] = useState("");
  const [lpjFilter, setLpjFilter] = useState("all");

  const filtered = data.filter((item) => {
    const matchSearch =
      search === "" ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.picName.toLowerCase().includes(search.toLowerCase()) ||
      item.taskCode.toLowerCase().includes(search.toLowerCase());

    const matchLpj =
      lpjFilter === "all" ||
      (lpjFilter === "submitted" && item.lpjSubmitted) ||
      (lpjFilter === "pending" && !item.lpjSubmitted);

    return matchSearch && matchLpj;
  });

  // Variance: positive = under budget, negative = over budget
  const getVariance = (budget: number, realization: number) => {
    if (budget === 0 && realization === 0) return { value: 0, label: "-", className: "" };
    const diff = budget - realization;
    const pct = budget > 0 ? (diff / budget) * 100 : 0;
    if (diff > 0) return { value: pct, label: `${pct.toFixed(0)}% under`, className: "text-emerald-600 dark:text-emerald-400" };
    if (diff < 0) return { value: pct, label: `${Math.abs(pct).toFixed(0)}% over`, className: "text-red-600 dark:text-red-400" };
    return { value: 0, label: "On budget", className: "text-muted-foreground" };
  };

  return (
    <div className="bg-card border border-border/50 rounded-xl">
      <div className="p-5 border-b border-border/50">
        <h3 className="font-bold text-foreground mb-1">LPJ Tracking</h3>
        <p className="text-xs text-muted-foreground mb-4">Accountability report status per task</p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={lpjFilter} onValueChange={setLpjFilter}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All LPJ Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All LPJ Status</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold w-20">Code</TableHead>
              <TableHead className="font-semibold">Task</TableHead>
              <TableHead className="font-semibold">PIC</TableHead>
              <TableHead className="font-semibold">Division</TableHead>
              <TableHead className="font-semibold text-right">Budget</TableHead>
              <TableHead className="font-semibold text-right">Realization</TableHead>
              <TableHead className="font-semibold text-right">Variance</TableHead>
              <TableHead className="font-semibold">Task Status</TableHead>
              <TableHead className="font-semibold text-center">LPJ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  No matching tasks found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => {
                const variance = getVariance(item.budget, item.budgetRealization);
                return (
                  <TableRow key={item._id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs text-muted-foreground">{item.taskCode}</TableCell>
                    <TableCell className="font-medium max-w-[180px] truncate">{item.title}</TableCell>
                    <TableCell className="text-sm">{item.picName}</TableCell>
                    <TableCell className="text-sm">{item.division}</TableCell>
                    <TableCell className="text-right text-sm font-mono">
                      {item.budget > 0 ? formatCurrency(item.budget) : "-"}
                    </TableCell>
                    <TableCell className="text-right text-sm font-mono">
                      {item.budgetRealization > 0 ? formatCurrency(item.budgetRealization) : "-"}
                    </TableCell>
                    <TableCell className={cn("text-right text-xs font-semibold", variance.className)}>
                      {variance.label}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} type="task" />
                    </TableCell>
                    <TableCell className="text-center">
                      {item.lpjSubmitted ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          {item.lpjSubmittedDate && (
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(item.lpjSubmittedDate)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
