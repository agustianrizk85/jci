import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { StatusBadge, formatDate } from "@/pages/app/_components/status-badges.tsx";
import { FolderKanban, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useNavigate } from "react-router-dom";

type UpcomingProject = {
  _id: string;
  name: string;
  ownerName: string;
  division: string;
  startDate: string;
  endDate: string;
  status: string;
};

export default function ActiveProjects({ projects }: { projects: UpcomingProject[] }) {
  const navigate = useNavigate();

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-violet-500" />
            Active Projects
          </CardTitle>
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => navigate("/app/projects")}>
            View all <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        {projects.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No active projects</p>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <div
                key={project._id}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-medium text-foreground truncate">{project.name}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-muted-foreground">{project.ownerName}</span>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] text-muted-foreground">{project.division}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <span>{formatDate(project.startDate)}</span>
                    <span>→</span>
                    <span>{formatDate(project.endDate)}</span>
                  </div>
                </div>
                <StatusBadge status={project.status} type="project" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
