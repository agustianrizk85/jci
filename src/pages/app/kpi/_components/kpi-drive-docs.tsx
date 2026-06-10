import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { ExternalLink, FolderOpen, Copy, Check, FileText, Maximize2, Minimize2 } from "lucide-react";

// Folder Google Drive resmi JCI Jakarta — KPI documents
const DRIVE_FOLDER_ID = "1iWxCdUAEFPP2kxN0Rf1Z4sJZm0iqYXCn";
const DRIVE_VIEW_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;
const DRIVE_EMBED_URL = `https://drive.google.com/embeddedfolderview?id=${DRIVE_FOLDER_ID}#list`;
const DRIVE_EMBED_GRID = `https://drive.google.com/embeddedfolderview?id=${DRIVE_FOLDER_ID}#grid`;

export default function KpiDriveDocs() {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(DRIVE_VIEW_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failure
    }
  };

  return (
    <Card className="overflow-hidden border-2 border-amber-200/60 bg-gradient-to-br from-amber-50/70 to-white dark:from-amber-950/20 dark:to-background dark:border-amber-900/40">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md">
              <FolderOpen className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-lg lg:text-xl font-extrabold">
                  Dokumen Resmi KPI JCI Jakarta
                </CardTitle>
                <Badge variant="secondary" className="bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 font-semibold">
                  Google Drive
                </Badge>
              </div>
              <CardDescription className="mt-1 max-w-2xl">
                Template KPI, scorecard, panduan penilaian, dan dokumen rujukan resmi dari Local Organization JCI Jakarta.
                Akses untuk anggota & pengurus.
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={copyLink}
              className="gap-1.5"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-emerald-600" />
                  Tersalin!
                </>
              ) : (
                <>
                  <Copy className="size-4" />
                  Salin Link
                </>
              )}
            </Button>
            <Button
              size="sm"
              asChild
              className="gap-1.5 bg-amber-600 hover:bg-amber-700 text-white"
            >
              <a href={DRIVE_VIEW_URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" />
                Buka di Google Drive
              </a>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Toolbar embed */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background/70 px-3 py-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-4 text-amber-600" />
            <span>Preview daftar dokumen</span>
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant={viewMode === "list" ? "secondary" : "ghost"}
              onClick={() => setViewMode("list")}
              className="h-8 px-2.5 text-xs"
            >
              Daftar
            </Button>
            <Button
              size="sm"
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              onClick={() => setViewMode("grid")}
              className="h-8 px-2.5 text-xs"
            >
              Grid
            </Button>
            <div className="mx-1 h-5 w-px bg-border" />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExpanded((v) => !v)}
              className="h-8 px-2.5 text-xs gap-1"
            >
              {expanded ? (
                <>
                  <Minimize2 className="size-3.5" />
                  Kecilkan
                </>
              ) : (
                <>
                  <Maximize2 className="size-3.5" />
                  Perbesar
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Embed Google Drive */}
        <div
          className="overflow-hidden rounded-lg border bg-white shadow-inner transition-[height]"
          style={{ height: expanded ? 700 : 380 }}
        >
          <iframe
            src={viewMode === "list" ? DRIVE_EMBED_URL : DRIVE_EMBED_GRID}
            title="Dokumen KPI JCI Jakarta — Google Drive"
            className="h-full w-full"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Info & catatan akses */}
        <div className="mt-3 rounded-lg border border-dashed border-amber-300/70 bg-amber-50/50 dark:bg-amber-950/10 px-4 py-3 text-xs text-muted-foreground">
          <p className="leading-relaxed">
            <span className="font-semibold text-amber-700 dark:text-amber-300">💡 Tips:</span>{" "}
            Jika preview tidak muncul atau bertuliskan "permission required",
            pastikan akun Google kamu sudah ditambahkan ke folder.
            Klik <span className="font-medium">"Buka di Google Drive"</span> dan login pakai akun JCI kamu.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
