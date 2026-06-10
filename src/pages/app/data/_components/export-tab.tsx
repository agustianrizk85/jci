import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Download, Users, FolderKanban, ClipboardList, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { toast } from "sonner";
import Papa from "papaparse";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { toDateInputValue } from "@/lib/utils.ts";

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function today() {
  return new Date().toISOString().split("T")[0];
}

export default function ExportTab() {
  const members = useQuery(api.members.listAll, {});
  const projects = useQuery(api.projects.listAll, {});
  const tasks = useQuery(api.tasks.listAll, {});

  const isLoading = members === undefined || projects === undefined || tasks === undefined;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    );
  }

  const handleExportMembers = () => {
    const data = members.map((m) => ({
      "Name": m.name ?? "",
      "Email": m.email ?? "",
      "Role": m.role,
      "Division": m.division,
    }));
    const csv = Papa.unparse(data, { quotes: true, header: true });
    downloadCsv(csv, `jci-members-${today()}.csv`);
    toast.success(`Exported ${data.length} members`);
  };

  const handleExportProjects = () => {
    const data = projects.map((p) => ({
      "Project Name": p.name,
      "Owner": p.ownerName,
      "Division": p.division,
      "Start Date": toDateInputValue(p.startDate),
      "End Date": toDateInputValue(p.endDate),
      "Status": p.status,
    }));
    const csv = Papa.unparse(data, { quotes: true, header: true });
    downloadCsv(csv, `jci-projects-${today()}.csv`);
    toast.success(`Exported ${data.length} projects`);
  };

  const handleExportTasks = () => {
    const data = tasks.map((t) => ({
      "Task Code": t.taskCode,
      "Title": t.title,
      "Project": t.projectName ?? "",
      "Division": t.division,
      "Status": t.status,
      "Priority": t.priority,
      "Deadline": toDateInputValue(t.deadline),
      "PIC": t.picName,
      "Budget": t.budget,
      "Budget Realization": t.budgetRealization,
      "LPJ Submitted": t.lpjSubmitted ? "Yes" : "No",
      "Attendees": t.attendeeCount ?? "",
      "Notes": t.note ?? "",
    }));
    const csv = Papa.unparse(data, { quotes: true, header: true });
    downloadCsv(csv, `jci-tasks-${today()}.csv`);
    toast.success(`Exported ${data.length} tasks`);
  };

  const handleExportFinancial = () => {
    const data = tasks.map((t) => ({
      "Task Code": t.taskCode,
      "Title": t.title,
      "Division": t.division,
      "PIC": t.picName,
      "Budget (IDR)": t.budget,
      "Realization (IDR)": t.budgetRealization,
      "Utilization %": t.budget > 0 ? ((t.budgetRealization / t.budget) * 100).toFixed(1) : "0",
      "LPJ Submitted": t.lpjSubmitted ? "Yes" : "No",
    }));

    const totalBudget = tasks.reduce((s, t) => s + t.budget, 0);
    const totalRealization = tasks.reduce((s, t) => s + t.budgetRealization, 0);

    // Append summary row
    data.push({
      "Task Code": "",
      "Title": "TOTAL",
      "Division": "",
      "PIC": "",
      "Budget (IDR)": totalBudget,
      "Realization (IDR)": totalRealization,
      "Utilization %": totalBudget > 0 ? ((totalRealization / totalBudget) * 100).toFixed(1) : "0",
      "LPJ Submitted": "",
    });

    const csv = Papa.unparse(data, { quotes: true, header: true });
    downloadCsv(csv, `jci-financials-${today()}.csv`);
    toast.success(`Exported financial summary for ${tasks.length} tasks`);
  };

  const EXPORTS = [
    {
      title: "Members",
      description: `${members.length} members with roles and divisions`,
      icon: Users,
      count: members.length,
      action: handleExportMembers,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/40",
    },
    {
      title: "Projects",
      description: `${projects.length} projects with dates and status`,
      icon: FolderKanban,
      count: projects.length,
      action: handleExportProjects,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
    },
    {
      title: "Tasks",
      description: `${tasks.length} tasks with budgets and assignments`,
      icon: ClipboardList,
      count: tasks.length,
      action: handleExportTasks,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/40",
    },
    {
      title: "Financial Summary",
      description: `Budget & realization for ${tasks.length} tasks (${formatCurrency(tasks.reduce((s, t) => s + t.budget, 0))} total)`,
      icon: DollarSign,
      count: tasks.length,
      action: handleExportFinancial,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-950/40",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {EXPORTS.map((exp) => (
        <Card key={exp.title} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${exp.bg} flex items-center justify-center`}>
                <exp.icon className={`w-5 h-5 ${exp.color}`} />
              </div>
              <div>
                <CardTitle className="text-base">{exp.title}</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">{exp.description}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <Button size="sm" onClick={exp.action} className="w-full">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
