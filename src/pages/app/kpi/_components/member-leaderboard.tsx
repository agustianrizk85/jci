import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { formatCurrency } from "@/pages/app/_components/status-badges.tsx";
import { cn } from "@/lib/utils.ts";
import { Trophy } from "lucide-react";

type MemberRow = {
  name: string;
  tasks: number;
  completed: number;
  completionRate: number;
  lpjDone: number;
  lpjRate: number;
  budget: number;
  realization: number;
  attendees: number;
  points: number;
  pointsEarned: number;
  pointsRate: number;
};

const MEDAL_COLORS = [
  "text-amber-500", // gold
  "text-slate-400", // silver
  "text-orange-600 dark:text-orange-400", // bronze
];

export default function MemberLeaderboard({ data }: { data: MemberRow[] }) {
  if (data.length === 0) return null;

  return (
    <div className="bg-card border border-border/50 rounded-xl">
      <div className="p-5 border-b border-border/50">
        <h3 className="font-bold text-foreground mb-1">Member Performance</h3>
        <p className="text-xs text-muted-foreground">Ranked by points earned</p>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold w-12 text-center">#</TableHead>
              <TableHead className="font-semibold">Member</TableHead>
              <TableHead className="font-semibold text-center">Points</TableHead>
              <TableHead className="font-semibold text-center">Tasks</TableHead>
              <TableHead className="font-semibold text-center">Completed</TableHead>
              <TableHead className="font-semibold text-center">Rate</TableHead>
              <TableHead className="font-semibold text-center">LPJ</TableHead>
              <TableHead className="font-semibold text-right">Budget Managed</TableHead>
              <TableHead className="font-semibold text-center">Attendees</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((member, i) => (
              <TableRow key={member.name} className="hover:bg-muted/30">
                <TableCell className="text-center">
                  {i < 3 ? (
                    <Trophy className={cn("w-4 h-4 mx-auto", MEDAL_COLORS[i])} />
                  ) : (
                    <span className="text-xs text-muted-foreground font-mono">{i + 1}</span>
                  )}
                </TableCell>
                <TableCell className="font-semibold">{member.name}</TableCell>
                <TableCell className="text-center">
                  <span className="inline-flex items-center justify-center min-w-[36px] px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                    {member.pointsEarned}
                    {member.points > member.pointsEarned && (
                      <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                        / {member.points}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell className="text-center font-mono text-sm">{member.tasks}</TableCell>
                <TableCell className="text-center font-mono text-sm">{member.completed}</TableCell>
                <TableCell className="text-center">
                  <RateIndicator value={member.completionRate} />
                </TableCell>
                <TableCell className="text-center">
                  <RateIndicator value={member.lpjRate} />
                </TableCell>
                <TableCell className="text-right text-sm font-mono">
                  {member.budget > 0 ? formatCurrency(member.budget) : "-"}
                </TableCell>
                <TableCell className="text-center font-mono text-sm">
                  {member.attendees > 0 ? member.attendees : "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function RateIndicator({ value }: { value: number }) {
  const color =
    value >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : value >= 50
        ? "text-amber-600 dark:text-amber-400"
        : "text-red-600 dark:text-red-400";

  return <span className={cn("text-xs font-bold", color)}>{value}%</span>;
}
