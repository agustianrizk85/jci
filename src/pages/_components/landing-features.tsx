import { motion } from "motion/react";
import {
  BarChart3,
  FileSpreadsheet,
  CalendarRange,
  ClipboardCheck,
  Users2,
  Mail,
  GaugeCircle,
  Star,
} from "lucide-react";

const features = [
  {
    icon: BarChart3,
    title: "Performance Dashboard",
    description:
      "Real-time KPIs for every member with traffic-light scoring, leaderboards, and monthly breakdowns.",
  },
  {
    icon: FileSpreadsheet,
    title: "RAB & LPJ Management",
    description:
      "Estimate budgets, get approvals, then submit actuals with full accountability tracking.",
  },
  {
    icon: CalendarRange,
    title: "1-Year Event Roadmap",
    description:
      "Visual Gantt chart of the entire 2026 calendar with drag-and-drop scheduling.",
  },
  {
    icon: ClipboardCheck,
    title: "Task & Project Tracking",
    description:
      "Assign tasks to PICs, set priorities and deadlines, and track completion across divisions.",
  },
  {
    icon: Users2,
    title: "Member Directory",
    description:
      "Complete profiles with photos, roles, divisions, and performance history for the 2026 term.",
  },
  {
    icon: Star,
    title: "Post-Event Surveys",
    description:
      "Automatic feedback forms dispatched to attendees with ratings and qualitative analysis.",
  },
  {
    icon: GaugeCircle,
    title: "Role-Specific KPIs",
    description:
      "Custom metrics for President, EVP, VP, Treasurer, and more based on their unique responsibilities.",
  },
  {
    icon: Mail,
    title: "Automated Newsletter",
    description:
      "Auto-generated updates pulling recent events, outcomes, and upcoming schedules for members.",
  },
];

export default function LandingFeatures() {
  return (
    <section id="features" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center max-w-2xl mx-auto mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/20 text-accent-foreground rounded-full text-xs font-semibold tracking-wide uppercase mb-4">
            All-In-One Platform
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground text-balance">
            Everything you need to lead JCI Jakarta
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            From budget planning to performance reviews, manage every aspect of the 2026 term in one place.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="group relative p-6 rounded-xl bg-card border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-primary/15 to-accent/15 flex items-center justify-center mb-4 group-hover:from-primary/25 group-hover:to-accent/25 transition-all">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-bold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
