import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useState } from "react";
import { Plus, Search, ClipboardList } from "lucide-react";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import TaskTable from "./_components/task-table.tsx";
import TaskFormDialog from "./_components/task-form-dialog.tsx";

export default function TasksPage() {
  const tasks = useQuery(api.tasks.listAll, {});
  const members = useQuery(api.members.listAll, {});
  const projects = useQuery(api.projects.listAll, {});
  const dbDivisions = useQuery(api.admin.listDivisions, {});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  if (tasks === undefined || members === undefined || projects === undefined || dbDivisions === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-48 mb-2" />
        <Skeleton className="h-5 w-72 mb-8" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const memberNames = members.map((m) => m.name ?? "").filter(Boolean);
  const projectNames = projects.map((p) => p.name);
  const divisions = Array.from(
    new Set([
      ...dbDivisions.map((d) => d.name),
      ...tasks.map((t) => t.division),
    ])
  ).sort();

  const filtered = tasks.filter((t) => {
    const matchSearch =
      search === "" ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.picName.toLowerCase().includes(search.toLowerCase()) ||
      t.taskCode.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    const matchPriority = priorityFilter === "all" || t.priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  // Summary stats
  const totalBudget = tasks.reduce((sum, t) => sum + t.budget, 0);
  const totalRealized = tasks.reduce((sum, t) => sum + t.budgetRealization, 0);
  const completedCount = tasks.filter((t) => t.status === "complete").length;

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
            Tasks
          </h1>
          <p className="text-muted-foreground mt-1">
            {completedCount}/{tasks.length} completed
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 w-fit">
          <Plus className="w-4 h-4" /> New Task
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Total Tasks" value={String(tasks.length)} />
        <SummaryCard label="Completed" value={String(completedCount)} />
        <SummaryCard
          label="Total Budget"
          value={new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalBudget)}
        />
        <SummaryCard
          label="Total Realization"
          value={new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalRealized)}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by title, PIC, or code..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="complete">Complete</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="All Priorities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table or empty */}
      {filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardList /></EmptyMedia>
            <EmptyTitle>No tasks found</EmptyTitle>
            <EmptyDescription>
              {tasks.length === 0 ? "Create your first task to get started" : "Try adjusting your filters"}
            </EmptyDescription>
          </EmptyHeader>
          {tasks.length === 0 && (
            <EmptyContent>
              <Button size="sm" onClick={() => setCreateOpen(true)}>Create Task</Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <TaskTable tasks={filtered} memberNames={memberNames} projectNames={projectNames} divisions={divisions} />
      )}

      {createOpen && (
        <TaskFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          memberNames={memberNames}
          projectNames={projectNames}
          divisions={divisions}
        />
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 bg-card border border-border/50 rounded-xl">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-foreground mt-1 truncate">{value}</p>
    </div>
  );
}
