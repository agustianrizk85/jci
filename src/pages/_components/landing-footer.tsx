export default function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/50 bg-muted/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo-jci.png" alt="JCI Jakarta" className="w-8 h-8 rounded-lg object-contain" />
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
