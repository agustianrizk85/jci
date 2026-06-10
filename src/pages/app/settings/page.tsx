import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Settings, ShieldOff } from "lucide-react";
import DataOverview from "./_components/data-overview.tsx";
import UserManagement from "./_components/user-management.tsx";
import DivisionManagement from "./_components/division-management.tsx";
import DataMaintenance from "./_components/data-maintenance.tsx";
import RoleWeightsManagement from "./_components/role-weights-management.tsx";
import PeriodManagement from "./_components/period-management.tsx";

export default function SettingsPage() {
  const currentUser = useQuery(api.users.getCurrentUser, {});

  // Loading state
  if (currentUser === undefined) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-72" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  // Non-admin gate
  if (!currentUser || currentUser.role !== "Admin") {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
            <ShieldOff className="w-7 h-7 text-destructive" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">Admin Access Required</h1>
          <p className="text-muted-foreground">
            Only administrators can access the settings panel. Contact an admin if you need access.
          </p>
        </div>
      </div>
    );
  }

  return <SettingsContent />;
}

function SettingsContent() {
  const data = useQuery(api.admin.getStats, {});

  if (!data) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Settings className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-foreground tracking-tight">Admin Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage users, divisions, and application data
          </p>
        </div>
      </div>

      {/* Data overview */}
      <DataOverview counts={data.tableCounts} roleBreakdown={data.roleBreakdown} />

      {/* User management */}
      <UserManagement users={data.users} divisions={data.divisions} />

      {/* Division management + Data maintenance side by side on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DivisionManagement divisions={data.divisions} />
        <DataMaintenance />
      </div>

      {/* KPI configuration: role weights + period management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RoleWeightsManagement />
        <PeriodManagement />
      </div>
    </div>
  );
}
