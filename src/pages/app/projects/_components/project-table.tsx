import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { Button } from "@/components/ui/button.tsx";
import { StatusBadge, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { Pencil, Trash2, CalendarPlus } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { useState } from "react";
import ProjectFormDialog from "./project-form-dialog.tsx";
import { projectToCalendarUrl } from "@/pages/app/_components/google-calendar.ts";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { ConvexError } from "convex/values";

export default function ProjectTable({
  projects,
  memberNames,
  divisions,
}: {
  projects: Doc<"projects">[];
  memberNames: string[];
  divisions: string[];
}) {
  const removeProject = useMutation(api.projects.remove);
  const [editProject, setEditProject] = useState<Doc<"projects"> | null>(null);

  const handleDelete = async (project: Doc<"projects">) => {
    try {
      await removeProject({ projectId: project._id });
      toast.success(`"${project.name}" deleted`);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to delete project");
      }
    }
  };

  return (
    <>
      <div className="border rounded-xl overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Project Name</TableHead>
                <TableHead className="font-semibold">Owner</TableHead>
                <TableHead className="font-semibold">Division</TableHead>
                <TableHead className="font-semibold">Start</TableHead>
                <TableHead className="font-semibold">End</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold text-center">Points</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project._id} className="hover:bg-muted/30">
                  <TableCell className="font-medium max-w-[200px] truncate">
                    {project.name}
                  </TableCell>
                  <TableCell>{project.ownerName}</TableCell>
                  <TableCell>
                    <span className="text-xs font-medium text-muted-foreground">{project.division}</span>
                  </TableCell>
                  <TableCell className="text-sm">{formatDate(project.startDate)}</TableCell>
                  <TableCell className="text-sm">{formatDate(project.endDate)}</TableCell>
                  <TableCell>
                    <StatusBadge status={project.status} type="project" />
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                      {project.points ?? 1}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <a href={projectToCalendarUrl(project)} target="_blank" rel="noopener noreferrer" title="Add to Google Calendar">
                        <Button size="icon-sm" variant="ghost">
                          <CalendarPlus className="w-3.5 h-3.5 text-primary" />
                        </Button>
                      </a>
                      <Button size="icon-sm" variant="ghost" onClick={() => setEditProject(project)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => handleDelete(project)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {editProject && (
        <ProjectFormDialog
          open={!!editProject}
          onOpenChange={(open) => { if (!open) setEditProject(null); }}
          project={editProject}
          memberNames={memberNames}
          divisions={divisions}
        />
      )}
    </>
  );
}
