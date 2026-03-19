import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth.ts";
import {
  Shield,
  Users,
  LayoutDashboard,
  FolderKanban,
  DollarSign,
  Calendar,
  BarChart3,
  ClipboardList,
  Mail,
  LogOut,
  Menu,
  X,
  Settings,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { useState } from "react";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { toast } from "sonner";

const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/app" },
  { label: "Members", icon: Users, path: "/app/members" },
  { label: "Projects", icon: FolderKanban, path: "/app/projects" },
  { label: "Tasks", icon: ClipboardList, path: "/app/tasks" },
  { label: "Financials", icon: DollarSign, path: "/app/financials" },
  { label: "Roadmap", icon: Calendar, path: "/app/roadmap" },
  { label: "KPI Dashboard", icon: BarChart3, path: "/app/kpi" },
  { label: "Reports", icon: Mail, path: "/app/reports" },
  { label: "Data", icon: FileSpreadsheet, path: "/app/data" },
  { label: "Settings", icon: Settings, path: "/app/settings" },
];

// Pages that are built and ready
const READY_PATHS = new Set(["/app", "/app/members", "/app/projects", "/app/tasks", "/app/financials", "/app/roadmap", "/app/kpi", "/app/reports", "/app/data", "/app/settings"]);

export default function AppLayout() {
  const { removeUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNav = (path: string) => {
    if (READY_PATHS.has(path)) {
      navigate(path);
    } else {
      toast.info("Coming soon in a future milestone!", {
        description: "This feature is being built. Stay tuned!",
      });
    }
    setSidebarOpen(false);
  };

  const handleSignOut = async () => {
    await removeUser();
    navigate("/");
  };

  return (
    <>
    <AuthLoading>
      <div className="min-h-screen flex items-center justify-center">
        <Skeleton className="h-screen w-full" />
      </div>
    </AuthLoading>
    <Unauthenticated>
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 bg-background">
        <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center">
          <Shield className="w-7 h-7 text-primary-foreground" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-extrabold text-foreground">Sign in required</h1>
          <p className="text-muted-foreground">Please sign in to access JCI Jakarta Tracker</p>
        </div>
        <SignInButton />
      </div>
    </Unauthenticated>
    <Authenticated>
      <div className="min-h-screen flex bg-background">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
            <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-sidebar-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight">JCI Jakarta</span>
              <span className="text-[10px] font-medium text-sidebar-primary tracking-widest uppercase">
                Tracker 2026
              </span>
            </div>
            <button
              className="ml-auto lg:hidden text-sidebar-foreground/70 hover:text-sidebar-foreground"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.path;
              const isReady = READY_PATHS.has(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                    !isReady && "opacity-60",
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {item.label}
                  {!isReady && (
                    <span className="ml-auto text-[10px] bg-sidebar-accent/80 text-sidebar-accent-foreground/60 px-1.5 py-0.5 rounded">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-3 py-4 border-t border-sidebar-border">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile header */}
          <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-background sticky top-0 z-30">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <span className="font-bold text-sm">JCI Jakarta Tracker</span>
          </header>

          <main className="flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </Authenticated>
    </>
  );
}
