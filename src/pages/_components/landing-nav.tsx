import { Button } from "@/components/ui/button.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Authenticated, Unauthenticated } from "convex/react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";

export default function LandingNav() {
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-foreground leading-tight">
                JCI Jakarta
              </span>
              <span className="text-[10px] font-medium text-accent tracking-widest uppercase">
                Tracker 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Unauthenticated>
              <SignInButton />
            </Unauthenticated>
            <Authenticated>
              <Button size="sm" onClick={() => navigate("/dashboard")}>
                Open Dashboard
              </Button>
            </Authenticated>
          </div>
        </div>
      </div>
    </nav>
  );
}
