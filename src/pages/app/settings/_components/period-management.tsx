import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { Calendar, Plus, Archive, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Period = {
  _id: string;
  name: string;
  year: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  isArchived: boolean;
};

export default function PeriodManagement() {
  const periods = useQuery(api.periods.listAll, {}) as Period[] | undefined;
  const createPeriod = useMutation(api.periods.create);
  const activatePeriod = useMutation(api.periods.activate);
  const archivePeriod = useMutation(api.periods.archive);
  const removePeriod = useMutation(api.periods.remove);

  const [name, setName] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [creating, setCreating] = useState(false);

  const sorted = (periods ?? []).slice().sort(
    (a, b) => Number(b.year ?? 0) - Number(a.year ?? 0),
  );

  const handleCreate = async () => {
    if (!name.trim() || !year) {
      toast.error("Nama dan tahun wajib diisi");
      return;
    }
    setCreating(true);
    try {
      await createPeriod({
        name: name.trim(),
        year: Number(year),
        startDate: startDate || null,
        endDate: endDate || null,
        isActive: false,
      });
      setName("");
      setStartDate("");
      setEndDate("");
      toast.success("Periode dibuat");
    } catch (error) {
      toastError(error, "Gagal membuat periode");
    } finally {
      setCreating(false);
    }
  };

  const wrap = async (fn: () => Promise<unknown>, ok: string, err: string) => {
    try {
      await fn();
      toast.success(ok);
    } catch (error) {
      toastError(error, err);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          Periode Kepengurusan
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Kelola periode tahunan. Hanya satu periode aktif sekaligus — periode aktif
          jadi default untuk task/project baru.
        </p>
      </CardHeader>
      <CardContent className="px-4 pt-0 space-y-4">
        {/* Create form */}
        <div className="space-y-2 rounded-lg border border-border/60 p-3">
          <Label className="text-xs font-semibold">Buat periode baru</Label>
          <div className="grid grid-cols-2 gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama (e.g. Kepengurusan 2027)"
              className="h-8 text-sm"
            />
            <Input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Tahun"
              className="h-8 text-sm"
            />
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 text-sm"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <Button size="sm" onClick={handleCreate} disabled={creating} className="w-full gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Tambah Periode
          </Button>
        </div>

        {/* List */}
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Belum ada periode.
          </p>
        ) : (
          <div className="space-y-2">
            {sorted.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                    {p.isActive && <Badge className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15">AKTIF</Badge>}
                    {p.isArchived && <Badge variant="outline" className="text-[10px]">Arsip</Badge>}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                    {p.year}
                    {p.startDate ? ` · ${String(p.startDate).slice(0, 10)}` : ""}
                    {p.endDate ? ` → ${String(p.endDate).slice(0, 10)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!p.isActive && !p.isArchived && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        wrap(
                          () => activatePeriod({ periodId: p._id }),
                          `"${p.name}" diaktifkan`,
                          "Gagal aktivasi",
                        )
                      }
                      className="gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aktifkan
                    </Button>
                  )}
                  {!p.isArchived && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      title="Arsipkan"
                      onClick={() =>
                        wrap(
                          () => archivePeriod({ periodId: p._id }),
                          `"${p.name}" diarsipkan`,
                          "Gagal arsip",
                        )
                      }
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    title="Hapus (hanya jika belum dipakai)"
                    onClick={() =>
                      wrap(
                        () => removePeriod({ periodId: p._id }),
                        `"${p.name}" dihapus`,
                        "Gagal hapus",
                      )
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function toastError(error: unknown, fallback: string) {
  if (error instanceof ConvexError) {
    const { message } = error.data as { message?: string };
    toast.error(message ?? fallback);
  } else {
    toast.error(fallback);
  }
}
