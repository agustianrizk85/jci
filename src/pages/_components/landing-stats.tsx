import { motion } from "motion/react";
import { Users, TrendingUp, CalendarCheck, DollarSign } from "lucide-react";

const stats = [
  { icon: Users, value: "10", label: "BOD & EXCOM Members", color: "text-primary" },
  { icon: CalendarCheck, value: "15+", label: "Events Tracked", color: "text-accent" },
  { icon: TrendingUp, value: "100%", label: "Task Completion", color: "text-primary" },
  { icon: DollarSign, value: "45M+", label: "Budget Managed (IDR)", color: "text-accent" },
];

export default function LandingStats() {
  return (
    <section className="py-16 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              className="text-center p-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <div className="w-12 h-12 rounded-xl bg-card border border-border/50 flex items-center justify-center mx-auto mb-4">
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className={`text-3xl sm:text-4xl font-extrabold ${stat.color}`}>
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground mt-1 font-medium">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
