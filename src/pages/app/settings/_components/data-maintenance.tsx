import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import { Trash2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog.tsx";

const PURGEABLE_TABLES = [
  { key: "comments" as const, label: "Comments", description: "All task comments" },
  { key: "activityLogs" as const, label: "Activity Logs", description: "All task activity history" },
  { key: "surveys" as const, label: "Surveys", description: "All survey responses" },
  { key: "newsletters" as const, label: "Newsletters", description: "All newsletter drafts" },
];

export default function DataMaintenance() {
  const purgeTable = useMutation(api.admin.purgeTable);
  const [confirmTarget, setConfirmTarget] = useState<typeof PURGEABLE_TABLES[number] | null>(null);
  const [purging, setPurging] = useState(false);

  const handlePurge = async () => {
    if (!confirmTarget) return;
    setPurging(true);
    try {
      const count = await purgeTable({ table: confirmTarget.key });
      toast.success(`Deleted ${count} ${confirmTarget.label.toLowerCase()}`);
      setConfirmTarget(null);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to purge data");
      }
    } finally {
      setPurging(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            Data Maintenance
          </CardTitle>
          <p className="text-xs text-muted-foreground">Bulk delete data for specific tables. This action cannot be undone.</p>
        </CardHeader>
        <CardContent className="px-4 pt-0">
          <div className="space-y-2">
            {PURGEABLE_TABLES.map((table) => (
              <div
                key={table.key}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{table.label}</p>
                  <p className="text-[11px] text-muted-foreground">{table.description}</p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setConfirmTarget(table)}
                >
                  <Trash2 className="w-3 h-3" />
                  Purge
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Confirm dialog */}
      {confirmTarget && (
        <Dialog open={!!confirmTarget} onOpenChange={(open) => { if (!open) setConfirmTarget(null); }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Confirm Purge
              </DialogTitle>
              <DialogDescription>
                This will permanently delete all <strong>{confirmTarget.label.toLowerCase()}</strong> data. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setConfirmTarget(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handlePurge} disabled={purging}>
                {purging ? "Deleting..." : `Delete all ${confirmTarget.label.toLowerCase()}`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
