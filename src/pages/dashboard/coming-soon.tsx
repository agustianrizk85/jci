import { Shield } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

export default function DashboardComingSoon() {
  useEffect(() => {
    toast.info("Coming soon in a future milestone!", {
      description: "The full dashboard is being built. Stay tuned!",
    });
  }, []);

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="text-center space-y-6 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-extrabold text-foreground">
          Dashboard Coming Soon
        </h1>
        <p className="text-muted-foreground">
          The full KPI tracking dashboard with performance metrics, budget
          management, and event coordination is being built in upcoming
          milestones.
        </p>
      </div>
    </div>
  );
}
