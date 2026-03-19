import { Shield } from "lucide-react";

export default function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/50 bg-muted/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <span className="font-bold text-foreground">JCI Jakarta Tracker</span>
              <span className="text-xs text-muted-foreground ml-2">2026 Term</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {year} JCI Jakarta. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
