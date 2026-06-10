import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import SurveyTab from "./_components/survey-tab.tsx";
import NewsletterTab from "./_components/newsletter-tab.tsx";
import PdfExportTab from "./_components/pdf-export-tab.tsx";
import LpjTab from "./_components/lpj-tab.tsx";
import AnnualReportTab from "./_components/annual-report-tab.tsx";

export default function ReportsPage() {
  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
          Reports & Surveys
        </h1>
        <p className="text-muted-foreground mt-1">
          Surveys, newsletters, LPJ accountability reports, and exportable PDF reports
        </p>
      </div>

      <Tabs defaultValue="annual" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="annual">Laporan Tahunan</TabsTrigger>
          <TabsTrigger value="surveys">Surveys</TabsTrigger>
          <TabsTrigger value="lpj">LPJ Reports</TabsTrigger>
          <TabsTrigger value="newsletters">Newsletters</TabsTrigger>
          <TabsTrigger value="export">PDF Export</TabsTrigger>
        </TabsList>

        <TabsContent value="annual">
          <AnnualReportTab />
        </TabsContent>

        <TabsContent value="surveys">
          <SurveyTab />
        </TabsContent>

        <TabsContent value="lpj">
          <LpjTab />
        </TabsContent>

        <TabsContent value="newsletters">
          <NewsletterTab />
        </TabsContent>

        <TabsContent value="export">
          <PdfExportTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
