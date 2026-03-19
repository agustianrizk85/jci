import { Button } from "@/components/ui/button.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Authenticated, Unauthenticated } from "convex/react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";

export default function LandingCTA() {
  const navigate = useNavigate();

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="relative rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-12 sm:p-16 text-center overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          {/* Decorative circle */}
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-accent/20 rounded-full blur-2xl" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-accent/15 rounded-full blur-xl" />

          <div className="relative z-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-primary-foreground text-balance">
              Ready to lead with data?
            </h2>
            <p className="mt-4 text-primary-foreground/80 text-lg max-w-xl mx-auto">
              Sign in to access real-time dashboards, manage budgets, and track
              every initiative for JCI Jakarta 2026.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Unauthenticated>
                <SignInButton />
              </Unauthenticated>
              <Authenticated>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => navigate("/dashboard")}
                  className="gap-2"
                >
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </Button>
              </Authenticated>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
