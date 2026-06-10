import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Download, Upload } from "lucide-react";
import ExportTab from "./_components/export-tab.tsx";
import ImportTab from "./_components/import-tab.tsx";
import { useIsAdmin } from "@/hooks/use-is-admin.ts";

export default function DataPage() {
  const isAdmin = useIsAdmin();
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
          Data Import & Export
        </h1>
        <p className="text-muted-foreground mt-1">
          Export your data as CSV{isAdmin ? " or import records from spreadsheets" : ""}
        </p>
      </div>

      <Tabs defaultValue="export" className="space-y-6">
        <TabsList>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Import
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="export">
          <ExportTab />
        </TabsContent>
        {isAdmin && (
          <TabsContent value="import">
            <ImportTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
