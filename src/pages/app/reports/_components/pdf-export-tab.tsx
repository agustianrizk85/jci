import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useState } from "react";
import { Download, FileText, Wallet, BarChart3, Loader2 } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function PdfExportTab() {
  const financials = useQuery(api.financials.getSummary, {});
  const kpi = useQuery(api.kpi.getMetrics, {});
  const surveys = useQuery(api.surveys.getSummary, {});
  const [generating, setGenerating] = useState<string | null>(null);

  if (financials === undefined || kpi === undefined || surveys === undefined) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const formatIDR = (amount: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(amount);

  const generateFinancialPdf = () => {
    setGenerating("financial");
    try {
      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("JCI Jakarta 2026", 105, 18, { align: "center" });
      doc.setFontSize(14);
      doc.setFont("helvetica", "normal");
      doc.text("Financial Report - RAB & LPJ", 105, 26, { align: "center" });
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 105, 33, { align: "center" });
      doc.setTextColor(0, 0, 0);

      // Summary
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Summary", 14, 45);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Total Budget (RAB): ${formatIDR(financials.totalBudget)}`, 14, 53);
      doc.text(`Total Realization (LPJ): ${formatIDR(financials.totalRealization)}`, 14, 60);
      doc.text(`Budget Utilization: ${financials.totalBudget > 0 ? ((financials.totalRealization / financials.totalBudget) * 100).toFixed(1) : 0}%`, 14, 67);
      doc.text(`LPJ Submitted: ${financials.lpjSubmittedCount} of ${financials.totalTasks} tasks`, 14, 74);

      // Division breakdown table
      autoTable(doc, {
        startY: 84,
        head: [["Division", "Budget (RAB)", "Realization (LPJ)", "Tasks"]],
        body: financials.byDivision.map((d) => [
          d.name,
          formatIDR(d.budget),
          formatIDR(d.realization),
          String(d.taskCount),
        ]),
        theme: "striped",
        headStyles: { fillColor: [13, 71, 161], fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        columnStyles: {
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "center" },
        },
      });

      // Task-level LPJ table
      const finalY1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Task-Level Financial Details", 14, finalY1);

      autoTable(doc, {
        startY: finalY1 + 4,
        head: [["Code", "Task", "PIC", "Budget", "Realization", "LPJ"]],
        body: financials.lpjDetails.map((t) => [
          t.taskCode,
          t.title.length > 25 ? t.title.substring(0, 25) + "..." : t.title,
          t.picName,
          t.budget > 0 ? formatIDR(t.budget) : "-",
          t.budgetRealization > 0 ? formatIDR(t.budgetRealization) : "-",
          t.lpjSubmitted ? "Yes" : "No",
        ]),
        theme: "striped",
        headStyles: { fillColor: [13, 71, 161], fontSize: 8 },
        bodyStyles: { fontSize: 8 },
        columnStyles: {
          3: { halign: "right" },
          4: { halign: "right" },
          5: { halign: "center" },
        },
      });

      doc.save("JCI-Jakarta-Financial-Report-2026.pdf");
      toast.success("Financial report exported");
    } catch {
      toast.error("Failed to generate PDF");
    } finally {
      setGenerating(null);
    }
  };

  const generateKpiPdf = () => {
    setGenerating("kpi");
    try {
      const doc = new jsPDF();
      const s = kpi.scorecards;

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("JCI Jakarta 2026", 105, 18, { align: "center" });
      doc.setFontSize(14);
      doc.setFont("helvetica", "normal");
      doc.text("KPI Performance Report", 105, 26, { align: "center" });
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 105, 33, { align: "center" });
      doc.setTextColor(0, 0, 0);

      // KPI Summary
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Key Performance Indicators", 14, 45);

      autoTable(doc, {
        startY: 50,
        head: [["Metric", "Value"]],
        body: [
          ["Task Completion Rate", `${s.taskCompletionRate}% (${s.completedTasks}/${s.totalTasks})`],
          ["Project Completion Rate", `${s.projectCompletionRate}% (${s.completedProjects}/${s.totalProjects})`],
          ["LPJ Submission Rate", `${s.lpjRate}% (${s.lpjSubmitted}/${s.totalTasks})`],
          ["Budget Utilization", `${s.budgetUtilization}%`],
          ["Total Budget", formatIDR(s.totalBudget)],
          ["Total Realization", formatIDR(s.totalRealization)],
          ["Total Attendees", String(s.totalAttendees)],
          ["Active Members", String(s.totalMembers)],
        ],
        theme: "grid",
        headStyles: { fillColor: [21, 101, 192], fontSize: 10 },
        bodyStyles: { fontSize: 10 },
        columnStyles: { 1: { fontStyle: "bold" } },
      });

      // Member leaderboard
      const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Member Performance Leaderboard", 14, finalY);

      autoTable(doc, {
        startY: finalY + 4,
        head: [["#", "Member", "Tasks", "Completed", "Rate", "LPJ Rate", "Attendees"]],
        body: kpi.memberLeaderboard.map((m, i) => [
          String(i + 1),
          m.name,
          String(m.tasks),
          String(m.completed),
          `${m.completionRate}%`,
          `${m.lpjRate}%`,
          String(m.attendees),
        ]),
        theme: "striped",
        headStyles: { fillColor: [21, 101, 192], fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        columnStyles: {
          0: { halign: "center", cellWidth: 12 },
          4: { halign: "center" },
          5: { halign: "center" },
          6: { halign: "center" },
        },
      });

      doc.save("JCI-Jakarta-KPI-Report-2026.pdf");
      toast.success("KPI report exported");
    } catch {
      toast.error("Failed to generate PDF");
    } finally {
      setGenerating(null);
    }
  };

  const generateSurveyPdf = () => {
    setGenerating("survey");
    try {
      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("JCI Jakarta 2026", 105, 18, { align: "center" });
      doc.setFontSize(14);
      doc.setFont("helvetica", "normal");
      doc.text("Survey Results Report", 105, 26, { align: "center" });
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 105, 33, { align: "center" });
      doc.setTextColor(0, 0, 0);

      doc.setFontSize(10);
      doc.text(`Total Responses: ${surveys.totalResponses}`, 14, 45);

      if (surveys.summaries.filter((s) => s.responseCount > 0).length > 0) {
        autoTable(doc, {
          startY: 52,
          head: [["Project", "Responses", "Avg Rating"]],
          body: surveys.summaries
            .filter((s) => s.responseCount > 0)
            .map((s) => [s.projectName, String(s.responseCount), `${s.avgRating.toFixed(1)} / 5`]),
          theme: "striped",
          headStyles: { fillColor: [156, 39, 176], fontSize: 10 },
          bodyStyles: { fontSize: 10 },
          columnStyles: { 1: { halign: "center" }, 2: { halign: "center" } },
        });

        // Individual responses
        if (surveys.recentSurveys.length > 0) {
          const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
          doc.setFontSize(12);
          doc.setFont("helvetica", "bold");
          doc.text("Individual Responses", 14, finalY);

          autoTable(doc, {
            startY: finalY + 4,
            head: [["Respondent", "Project", "Rating", "Feedback"]],
            body: surveys.recentSurveys.map((s) => [
              s.respondentName,
              s.projectName,
              `${s.overallRating}/5`,
              (s.feedback ?? "-").substring(0, 50),
            ]),
            theme: "striped",
            headStyles: { fillColor: [156, 39, 176], fontSize: 9 },
            bodyStyles: { fontSize: 9 },
            columnStyles: { 2: { halign: "center" } },
          });
        }
      } else {
        doc.setFontSize(11);
        doc.text("No survey data available yet.", 14, 55);
      }

      doc.save("JCI-Jakarta-Survey-Report-2026.pdf");
      toast.success("Survey report exported");
    } catch {
      toast.error("Failed to generate PDF");
    } finally {
      setGenerating(null);
    }
  };

  const reports = [
    {
      key: "financial",
      title: "Financial Report (RAB & LPJ)",
      description: "Budget vs realization breakdown by division and task, including LPJ submission status",
      icon: Wallet,
      color: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30",
      generate: generateFinancialPdf,
    },
    {
      key: "kpi",
      title: "KPI Performance Report",
      description: "Completion rates, budget utilization, member leaderboard, and attendee stats",
      icon: BarChart3,
      color: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30",
      generate: generateKpiPdf,
    },
    {
      key: "survey",
      title: "Survey Results Report",
      description: "Project ratings summary and individual feedback responses",
      icon: FileText,
      color: "text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/30",
      generate: generateSurveyPdf,
    },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Export reports as PDF documents for offline sharing and archival.</p>
      {reports.map((report) => {
        const Icon = report.icon;
        const isGenerating = generating === report.key;
        return (
          <div key={report.key} className="bg-card border border-border/50 rounded-xl p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${report.color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-foreground text-sm">{report.title}</h4>
              <p className="text-xs text-muted-foreground mt-0.5">{report.description}</p>
            </div>
            <Button onClick={report.generate} disabled={!!generating} className="gap-2 shrink-0">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isGenerating ? "Generating..." : "Export PDF"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
