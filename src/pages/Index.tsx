import LandingHero from "./_components/landing-hero.tsx";
import LandingFeatures from "./_components/landing-features.tsx";
import LandingStats from "./_components/landing-stats.tsx";
import LandingCTA from "./_components/landing-cta.tsx";
import LandingFooter from "./_components/landing-footer.tsx";
import LandingNav from "./_components/landing-nav.tsx";

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <LandingHero />
      <LandingStats />
      <LandingFeatures />
      <LandingCTA />
      <LandingFooter />
    </div>
  );
}
