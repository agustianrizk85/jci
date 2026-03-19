import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import { Plus, Trash2, Building2, Users } from "lucide-react";
import { useState } from "react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type DivisionRow = {
  _id: Id<"divisions">;
  name: string;
  memberCount: number;
};

export default function DivisionManagement({ divisions }: { divisions: DivisionRow[] }) {
  const addDivision = useMutation(api.admin.addDivision);
  const removeDivision = useMutation(api.admin.removeDivision);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      await addDivision({ name: newName.trim() });
      setNewName("");
      toast.success("Division added");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to add division");
      }
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (divisionId: Id<"divisions">, name: string) => {
    try {
      await removeDivision({ divisionId });
      toast.success(`"${name}" removed`);
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to remove division");
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Division Management
        </CardTitle>
        <p className="text-xs text-muted-foreground">Add or remove organizational divisions</p>
      </CardHeader>
      <CardContent className="px-4 pt-0 space-y-4">
        {/* Add division */}
        <div className="flex items-center gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="New division name..."
            className="flex-1 h-9 text-sm"
          />
          <Button size="sm" onClick={handleAdd} disabled={!newName.trim() || adding} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Add
          </Button>
        </div>

        {/* Divisions list */}
        {divisions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No divisions created yet. Add one above.
          </p>
        ) : (
          <div className="space-y-2">
            {divisions.map((div) => (
              <div
                key={div._id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{div.name}</p>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Users className="w-3 h-3" />
                      <span>{div.memberCount} member{div.memberCount !== 1 ? "s" : ""}</span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemove(div._id, div.name)}
                  title={div.memberCount > 0 ? "Reassign members first" : "Remove division"}
                >
                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
