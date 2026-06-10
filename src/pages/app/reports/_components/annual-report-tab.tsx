import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table.tsx";
import { Calendar, Trophy } from "lucide-react";

type AnnualReportRow = {
  period: {
    _id: string;
    name: string;
    year: number;
    isActive: boolean;
    isArchived: boolean;
  };
  totalTasks: number;
  completedTasks: number;
  totalProjects: number;
  completedProjects: number;
  totalPoints: number;
  memberLeaderboard: Array<{
    name: string;
    pointsEarned: number;
    completed: number;
    tasks: number;
  }>;
};

export default function AnnualReportTab() {
  const data = useQuery(api.kpi.getAnnualReport, {}) as AnnualReportRow[] | undefined;

  if (data === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">
            Belum ada periode kepengurusan. Buat dulu di Settings → Periode Kepengurusan.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {data.map((row) => (
        <Card key={row.period._id}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold">
                  {row.period.name}
                </CardTitle>
                <span className="text-sm font-mono text-muted-foreground">{row.period.year}</span>
                {row.period.isActive && (
                  <Badge className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15">
                    AKTIF
                  </Badge>
                )}
                {row.period.isArchived && (
                  <Badge variant="outline" className="text-[10px]">Arsip</Badge>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <Stat label="Tasks" value={`${row.completedTasks}/${row.totalTasks}`} />
                <Stat label="Projects" value={`${row.completedProjects}/${row.totalProjects}`} />
                <Stat
                  label="Total Poin"
                  value={String(row.totalPoints)}
                  emphasis
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {row.memberLeaderboard.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Belum ada poin yang terdistribusi di periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Anggota</TableHead>
                      <TableHead className="text-center">Poin</TableHead>
                      <TableHead className="text-center">Tasks</TableHead>
                      <TableHead className="text-center">Selesai</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {row.memberLeaderboard.map((m, i) => (
                      <TableRow key={m.name}>
                        <TableCell className="text-center">
                          {i < 3 ? (
                            <Trophy
                              className={
                                i === 0
                                  ? "w-4 h-4 mx-auto text-amber-500"
                                  : i === 1
                                    ? "w-4 h-4 mx-auto text-slate-400"
                                    : "w-4 h-4 mx-auto text-orange-600"
                              }
                            />
                          ) : (
                            <span className="text-xs font-mono text-muted-foreground">{i + 1}</span>
                          )}
                        </TableCell>
                        <TableCell className="font-semibold">{m.name}</TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center justify-center min-w-[36px] px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                            {m.pointsEarned}
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-mono text-sm">{m.tasks}</TableCell>
                        <TableCell className="text-center font-mono text-sm">{m.completed}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Stat({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="text-right">
      <p className="text-[10px] uppercase tracking-wide">{label}</p>
      <p className={emphasis ? "text-base font-extrabold text-primary" : "text-sm font-bold text-foreground"}>
        {value}
      </p>
    </div>
  );
}
