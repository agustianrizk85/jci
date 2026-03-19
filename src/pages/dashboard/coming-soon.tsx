import { Button } from "@/components/ui/button.tsx";
import { Shield, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { toast } from "sonner";

export default function DashboardComingSoon() {
  const navigate = useNavigate();

  useEffect(() => {
    toast.info("Coming soon in a future milestone!", {
      description: "The full dashboard is being built. Stay tuned!",
    });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-6 max-w-md mx-auto px-4">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-extrabold text-foreground">
          Dashboard Coming Soon
        </h1>
        <p className="text-muted-foreground">
          The full JCI Jakarta Tracker dashboard with KPI tracking, budget
          management, and event coordination is being built in upcoming
          milestones.
        </p>
        <Button onClick={() => navigate("/")} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Button>
      </div>
    </div>
  );
}
