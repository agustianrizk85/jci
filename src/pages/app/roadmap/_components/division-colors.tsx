import { cn } from "@/lib/utils.ts";

/** Division color palette — deterministic mapping from division name to color */
const DIVISION_COLORS: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  "EVP External": {
    bg: "bg-blue-50 dark:bg-blue-950/40",
    border: "border-blue-300 dark:border-blue-700",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  "EVP Internal": {
    bg: "bg-violet-50 dark:bg-violet-950/40",
    border: "border-violet-300 dark:border-violet-700",
    text: "text-violet-700 dark:text-violet-300",
    dot: "bg-violet-500",
  },
  "VP Internal": {
    bg: "bg-indigo-50 dark:bg-indigo-950/40",
    border: "border-indigo-300 dark:border-indigo-700",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
  },
  "VP External": {
    bg: "bg-cyan-50 dark:bg-cyan-950/40",
    border: "border-cyan-300 dark:border-cyan-700",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
  },
  President: {
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-300 dark:border-amber-700",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  "Secretary General": {
    bg: "bg-teal-50 dark:bg-teal-950/40",
    border: "border-teal-300 dark:border-teal-700",
    text: "text-teal-700 dark:text-teal-300",
    dot: "bg-teal-500",
  },
  "Executive Vice President Internal": {
    bg: "bg-purple-50 dark:bg-purple-950/40",
    border: "border-purple-300 dark:border-purple-700",
    text: "text-purple-700 dark:text-purple-300",
    dot: "bg-purple-500",
  },
  "Local Treasure": {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-300 dark:border-emerald-700",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  LP: {
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-300 dark:border-rose-700",
    text: "text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  IPP: {
    bg: "bg-orange-50 dark:bg-orange-950/40",
    border: "border-orange-300 dark:border-orange-700",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
  },
  SG: {
    bg: "bg-teal-50 dark:bg-teal-950/40",
    border: "border-teal-300 dark:border-teal-700",
    text: "text-teal-700 dark:text-teal-300",
    dot: "bg-teal-500",
  },
  LT: {
    bg: "bg-lime-50 dark:bg-lime-950/40",
    border: "border-lime-300 dark:border-lime-700",
    text: "text-lime-700 dark:text-lime-300",
    dot: "bg-lime-600",
  },
};

const FALLBACK = {
  bg: "bg-slate-50 dark:bg-slate-950/40",
  border: "border-slate-300 dark:border-slate-700",
  text: "text-slate-700 dark:text-slate-300",
  dot: "bg-slate-500",
};

export function getDivisionColor(division: string) {
  return DIVISION_COLORS[division] ?? FALLBACK;
}

export function DivisionDot({ division, className }: { division: string; className?: string }) {
  const color = getDivisionColor(division);
  return <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", color.dot, className)} />;
}

export function DivisionBadge({ division }: { division: string }) {
  const color = getDivisionColor(division);
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border", color.bg, color.border, color.text)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", color.dot)} />
      {division}
    </span>
  );
}
