import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useState } from "react";
import { Plus, Search, FolderKanban } from "lucide-react";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import ProjectTable from "./_components/project-table.tsx";
import ProjectFormDialog from "./_components/project-form-dialog.tsx";

export default function ProjectsPage() {
  const projects = useQuery(api.projects.listAll, {});
  const members = useQuery(api.members.listAll, {});
  const allDivisions = useQuery(api.admin.listDivisions, {});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  if (projects === undefined || members === undefined || allDivisions === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-48 mb-2" />
        <Skeleton className="h-5 w-72 mb-8" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const divisions = allDivisions.map((d) => d.name).sort();
  const memberNames = members.map((m) => m.name ?? "").filter(Boolean);

  const filtered = projects.filter((p) => {
    const matchSearch =
      search === "" ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.ownerName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    const matchDivision = divisionFilter === "all" || p.division === divisionFilter;
    return matchSearch && matchStatus && matchDivision;
  });

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
            Projects
          </h1>
          <p className="text-muted-foreground mt-1">
            {projects.length} projects for the 2026 term
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 w-fit">
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="planned">Planned</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Select value={divisionFilter} onValueChange={setDivisionFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All Divisions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Divisions</SelectItem>
            {divisions.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table or empty */}
      {filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><FolderKanban /></EmptyMedia>
            <EmptyTitle>No projects found</EmptyTitle>
            <EmptyDescription>
              {projects.length === 0 ? "Create your first project to get started" : "Try adjusting your filters"}
            </EmptyDescription>
          </EmptyHeader>
          {projects.length === 0 && (
            <EmptyContent>
              <Button size="sm" onClick={() => setCreateOpen(true)}>Create Project</Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <ProjectTable projects={filtered} memberNames={memberNames} divisions={divisions} />
      )}

      {createOpen && (
        <ProjectFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          memberNames={memberNames}
          divisions={divisions}
        />
      )}
    </div>
  );
}
