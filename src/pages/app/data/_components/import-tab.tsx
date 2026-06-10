import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table.tsx";
import { Upload, AlertCircle, CheckCircle, FolderKanban, ClipboardList, FileSpreadsheet } from "lucide-react";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import Papa from "papaparse";

type ImportType = "projects" | "tasks";

type ParsedRow = Record<string, string | number | boolean | undefined>;

/** Required columns for each import type */
const REQUIRED_COLUMNS: Record<ImportType, string[]> = {
  projects: ["name", "ownername", "division", "startdate", "enddate", "status"],
  tasks: ["taskcode", "title", "division", "status", "priority", "deadline", "picname", "budget", "budgetrealization", "lpjsubmitted"],
};

/** User-friendly column label mapping */
const COLUMN_LABELS: Record<ImportType, Record<string, string>> = {
  projects: {
    name: "Project Name",
    ownername: "Owner",
    division: "Division",
    startdate: "Start Date",
    enddate: "End Date",
    status: "Status",
  },
  tasks: {
    taskcode: "Task Code",
    title: "Title",
    projectname: "Project",
    division: "Division",
    status: "Status",
    priority: "Priority",
    deadline: "Deadline",
    picname: "PIC",
    budget: "Budget",
    budgetrealization: "Budget Realization",
    lpjsubmitted: "LPJ Submitted",
    note: "Notes",
    attendeecount: "Attendees",
  },
};

/** Normalize header names — trim, lowercase, remove spaces/underscores */
function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

export default function ImportTab() {
  const [importType, setImportType] = useState<ImportType>("projects");
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bulkImportProjects = useMutation(api.dataImport.bulkImportProjects);
  const bulkImportTasks = useMutation(api.dataImport.bulkImportTasks);

  const resetState = () => {
    setParsedData([]);
    setHeaders([]);
    setParseErrors([]);
    setValidationErrors([]);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleTypeChange = (type: ImportType) => {
    setImportType(type);
    resetState();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      setParseErrors(["Please upload a CSV file"]);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setParseErrors(["File size must be less than 5 MB"]);
      return;
    }

    resetState();

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      // dynamicTyping disabled: it converts date-looking cells to JS Date objects,
      // which then serialize to "Sun May 10 2026 ..." and break MySQL DATE inserts.
      dynamicTyping: false,
      transformHeader: (h) => normalizeHeader(h),
      complete: (results) => {
        if (results.errors.length > 0) {
          setParseErrors(results.errors.map((e) => `Row ${e.row ?? "?"}: ${e.message}`));
          return;
        }

        const foundHeaders = results.meta.fields ?? [];
        setHeaders(foundHeaders);

        // Check required columns
        const required = REQUIRED_COLUMNS[importType];
        const missing = required.filter((col) => !foundHeaders.includes(col));
        if (missing.length > 0) {
          const labels = COLUMN_LABELS[importType];
          const friendlyNames = missing.map((m) => labels[m] ?? m);
          setParseErrors([`Missing required columns: ${friendlyNames.join(", ")}`]);
          return;
        }

        const data = results.data as ParsedRow[];

        // Validate rows
        const vErrors: string[] = [];
        for (let i = 0; i < data.length; i++) {
          const row = data[i];
          const rowNum = i + 2;

          for (const col of required) {
            const val = row[col];
            if (val === undefined || val === null || val === "") {
              const labels = COLUMN_LABELS[importType];
              vErrors.push(`Row ${rowNum}: Missing "${labels[col] ?? col}"`);
            }
          }
        }

        if (vErrors.length > 0) {
          setValidationErrors(vErrors);
        }

        setParsedData(data);
      },
      error: (err) => {
        setParseErrors([`Parse error: ${err.message}`]);
      },
    });
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      if (importType === "projects") {
        const rows = parsedData.map((row) => ({
          name: String(row.name ?? ""),
          ownerName: String(row.ownername ?? ""),
          division: String(row.division ?? ""),
          startDate: String(row.startdate ?? ""),
          endDate: String(row.enddate ?? ""),
          status: String(row.status ?? "planned"),
        }));
        const result = await bulkImportProjects({ rows });
        setImportResult(result);
        if (result.imported > 0) {
          toast.success(
            `Imported ${result.imported} projects` +
              (result.errors.length > 0 ? ` (${result.errors.length} skipped)` : ""),
          );
        } else {
          toast.error(
            "No projects imported. See errors below.",
          );
        }
      } else {
        const rows = parsedData.map((row) => ({
          taskCode: String(row.taskcode ?? ""),
          title: String(row.title ?? ""),
          projectName: row.projectname ? String(row.projectname) : undefined,
          division: String(row.division ?? ""),
          status: String(row.status ?? "pending"),
          priority: String(row.priority ?? "medium"),
          deadline: String(row.deadline ?? ""),
          picName: String(row.picname ?? ""),
          budget: Number(row.budget) || 0,
          budgetRealization: Number(row.budgetrealization) || 0,
          note: row.note ? String(row.note) : undefined,
          attendeeCount: row.attendeecount ? Number(row.attendeecount) : undefined,
          lpjSubmitted: row.lpjsubmitted === true || String(row.lpjsubmitted).toLowerCase() === "yes" || String(row.lpjsubmitted).toLowerCase() === "true",
        }));
        const result = await bulkImportTasks({ rows });
        setImportResult(result);
        if (result.imported > 0) {
          toast.success(
            `Imported ${result.imported} tasks` +
              (result.errors.length > 0 ? ` (${result.errors.length} skipped)` : ""),
          );
        } else {
          toast.error("No tasks imported. See errors below.");
        }
      }
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Import failed. Please check your data and try again.");
      }
    } finally {
      setIsImporting(false);
    }
  };

  const previewColumns = importType === "projects"
    ? ["name", "ownername", "division", "startdate", "enddate", "status"]
    : ["taskcode", "title", "division", "status", "priority", "deadline", "picname", "budget"];

  const labels = COLUMN_LABELS[importType];

  return (
    <div className="space-y-6">
      {/* Import type selector */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Choose Data Type</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleTypeChange("projects")}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                importType === "projects"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <FolderKanban className={`w-5 h-5 ${importType === "projects" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <p className="text-sm font-medium">Projects</p>
                <p className="text-xs text-muted-foreground">Import project records</p>
              </div>
            </button>
            <button
              onClick={() => handleTypeChange("tasks")}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                importType === "tasks"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <ClipboardList className={`w-5 h-5 ${importType === "tasks" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <p className="text-sm font-medium">Tasks</p>
                <p className="text-xs text-muted-foreground">Import task records</p>
              </div>
            </button>
          </div>

          {/* Template hint */}
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs font-medium text-foreground mb-1 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Required CSV columns for {importType}
            </p>
            <p className="text-xs text-muted-foreground">
              {REQUIRED_COLUMNS[importType].map((c) => labels[c] ?? c).join(", ")}
            </p>
          </div>

          {/* File input */}
          <div className="space-y-2">
            <Label htmlFor="csv-file">Upload CSV file</Label>
            <Input
              id="csv-file"
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Parse errors */}
      {parseErrors.length > 0 && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-destructive mb-2">
            <AlertCircle className="w-4 h-4" />
            File Error
          </div>
          <ul className="text-sm text-destructive space-y-1">
            {parseErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Validation warnings */}
      {validationErrors.length > 0 && (
        <div className="rounded-lg border border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
            <AlertCircle className="w-4 h-4" />
            Validation Warnings ({validationErrors.length})
          </div>
          <ul className="text-sm text-amber-700 dark:text-amber-400 space-y-1 max-h-32 overflow-y-auto">
            {validationErrors.slice(0, 20).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
            {validationErrors.length > 20 && (
              <li className="font-medium">...and {validationErrors.length - 20} more</li>
            )}
          </ul>
        </div>
      )}

      {/* Preview table */}
      {parsedData.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Preview ({parsedData.length} row{parsedData.length !== 1 ? "s" : ""})
              </CardTitle>
              <Button
                size="sm"
                onClick={handleImport}
                disabled={isImporting || validationErrors.length > 0}
              >
                {isImporting ? (
                  <>
                    <Spinner />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Import {parsedData.length} {importType}
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto max-h-72">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold w-12">#</TableHead>
                      {previewColumns.map((col) => (
                        <TableHead key={col} className="font-semibold text-xs">
                          {labels[col] ?? col}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.slice(0, 50).map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                        {previewColumns.map((col) => (
                          <TableCell key={col} className="text-xs max-w-[140px] truncate">
                            {String(row[col] ?? "")}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {parsedData.length > 50 && (
                <div className="text-center text-xs text-muted-foreground py-2 bg-muted/30 border-t">
                  Showing first 50 of {parsedData.length} rows
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import result */}
      {importResult && (
        <div className="rounded-lg border border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-1">
            <CheckCircle className="w-4 h-4" />
            Import Complete
          </div>
          <p className="text-sm text-emerald-700 dark:text-emerald-400">
            Successfully imported {importResult.imported} {importType}.
          </p>
          {importResult.errors.length > 0 && (
            <ul className="text-sm text-amber-700 dark:text-amber-400 mt-2 space-y-1">
              {importResult.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
