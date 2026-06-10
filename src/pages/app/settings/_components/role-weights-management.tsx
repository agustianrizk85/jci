import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { Award, Save, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type RoleWeight = {
  _id: string;
  role: string;
  points: number;
  periodId: string | null;
};
type Period = { _id: string; name: string; year: number; isActive: boolean };

const DEFAULT_ROLES = ["EVP", "VP", "PD", "Member"] as const;

export default function RoleWeightsManagement() {
  const weights = useQuery(api.roleWeights.listAll, {}) as RoleWeight[] | undefined;
  const periods = useQuery(api.periods.listAll, {}) as Period[] | undefined;
  const upsertWeight = useMutation(api.roleWeights.upsert);
  const removeWeight = useMutation(api.roleWeights.remove);

  const [scope, setScope] = useState<string>("__default__");

  const periodOptions = useMemo(() => {
    return [
      { id: "__default__", label: "Default (semua periode)" },
      ...(periods ?? []).map((p) => ({
        id: p._id,
        label: `${p.name} (${p.year})${p.isActive ? " · aktif" : ""}`,
      })),
    ];
  }, [periods]);

  const periodIdForScope = scope === "__default__" ? null : scope;
  const rowsForScope = useMemo(() => {
    if (!weights) return [];
    const map = new Map<string, RoleWeight>();
    for (const w of weights) {
      if (w.periodId === periodIdForScope) {
        map.set(w.role.toLowerCase(), w);
      }
    }
    return DEFAULT_ROLES.map((role) => {
      const existing = map.get(role.toLowerCase());
      return {
        role,
        points: existing?.points ?? defaultFor(role),
        _id: existing?._id,
      };
    });
  }, [weights, periodIdForScope]);

  const handleSave = async (role: string, points: number) => {
    try {
      await upsertWeight({ role, points, periodId: periodIdForScope });
      toast.success(`Bobot "${role}" disimpan`);
    } catch (error) {
      toastError(error, "Gagal menyimpan bobot");
    }
  };

  const handleRemove = async (id: string, role: string) => {
    try {
      await removeWeight({ weightId: id });
      toast.success(`Bobot "${role}" dihapus (akan pakai default)`);
    } catch (error) {
      toastError(error, "Gagal menghapus bobot");
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Award className="w-4 h-4 text-primary" />
          Role Weights (Bobot Poin KPI)
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Atur poin per peran. Default berlaku jika tidak ada override per periode.
        </p>
      </CardHeader>
      <CardContent className="px-4 pt-0 space-y-4">
        <div className="space-y-2">
          <Label className="text-xs">Berlaku untuk</Label>
          <Select value={scope} onValueChange={setScope}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {periodOptions.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          {rowsForScope.map((row) => (
            <RoleWeightRow
              key={row.role}
              role={row.role}
              points={row.points}
              isOverride={!!row._id}
              onSave={(pts) => handleSave(row.role, pts)}
              onRemove={row._id ? () => handleRemove(row._id!, row.role) : undefined}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RoleWeightRow({
  role,
  points,
  isOverride,
  onSave,
  onRemove,
}: {
  role: string;
  points: number;
  isOverride: boolean;
  onSave: (points: number) => void | Promise<void>;
  onRemove?: () => void | Promise<void>;
}) {
  const [draft, setDraft] = useState(String(points));
  const dirty = Number(draft) !== points;
  return (
    <div className="grid grid-cols-[80px_1fr_auto_auto] items-center gap-2 p-2 rounded-lg bg-muted/40">
      <span className="text-sm font-bold text-foreground">{role}</span>
      <Input
        type="number"
        min={0}
        step={1}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="h-8 text-sm"
      />
      <Button
        size="sm"
        variant={dirty ? "default" : "outline"}
        disabled={!dirty}
        onClick={() => onSave(Number(draft) || 0)}
        className="gap-1.5"
      >
        <Save className="w-3 h-3" />
        Simpan
      </Button>
      {isOverride && onRemove && (
        <Button size="icon-sm" variant="ghost" onClick={onRemove} title="Hapus override">
          <Trash2 className="w-3.5 h-3.5 text-destructive" />
        </Button>
      )}
      {!isOverride && <span className="w-7" />}
    </div>
  );
}

function defaultFor(role: string): number {
  const m: Record<string, number> = { EVP: 2, PD: 2, VP: 1, Member: 1 };
  return m[role] ?? 1;
}

function toastError(error: unknown, fallback: string) {
  if (error instanceof ConvexError) {
    const { message } = error.data as { message?: string };
    toast.error(message ?? fallback);
  } else {
    toast.error(fallback);
  }
}
