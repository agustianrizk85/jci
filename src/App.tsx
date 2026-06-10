import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import { ErrorBoundary } from "./components/error-boundary.tsx";
import PwaInstallPrompt from "./components/pwa-install-prompt.tsx";
import { useServiceWorker } from "@/hooks/use-service-worker.ts";
import AuthCallback from "./pages/auth/Callback.tsx";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import AppLayout from "./pages/app/layout.tsx";
import MembersPage from "./pages/app/members/page.tsx";
import ProjectsPage from "./pages/app/projects/page.tsx";
import TasksPage from "./pages/app/tasks/page.tsx";
import DashboardPage from "./pages/app/dashboard/page.tsx";
import FinancialsPage from "./pages/app/financials/page.tsx";
import RoadmapPage from "./pages/app/roadmap/page.tsx";
import KpiPage from "./pages/app/kpi/page.tsx";
import ReportsPage from "./pages/app/reports/page.tsx";
import DataPage from "./pages/app/data/page.tsx";
import SettingsPage from "./pages/app/settings/page.tsx";
import FeedbackPage from "./pages/app/feedback/page.tsx";

export default function App() {
  useServiceWorker();

  return (
    <ErrorBoundary>
      <DefaultProviders>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* App routes with sidebar layout */}
            <Route element={<AppLayout />}>
              <Route path="/app" element={<DashboardPage />} />
              <Route path="/app/members" element={<MembersPage />} />
              <Route path="/app/projects" element={<ProjectsPage />} />
              <Route path="/app/tasks" element={<TasksPage />} />
              <Route path="/app/financials" element={<FinancialsPage />} />
              <Route path="/app/roadmap" element={<RoadmapPage />} />
              <Route path="/app/kpi" element={<KpiPage />} />
              <Route path="/app/reports" element={<ReportsPage />} />
              <Route path="/app/data" element={<DataPage />} />
              <Route path="/app/feedback" element={<FeedbackPage />} />
              <Route path="/app/settings" element={<SettingsPage />} />
            </Route>

            {/* Legacy redirect */}
            <Route path="/dashboard" element={<Navigate to="/app" replace />} />
            <Route path="/dashboard/*" element={<Navigate to="/app" replace />} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <PwaInstallPrompt />
        </BrowserRouter>
      </DefaultProviders>
    </ErrorBoundary>
  );
}
