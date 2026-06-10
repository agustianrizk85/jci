import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toDateInputValue(value: unknown): string {
  if (!value) return "";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    return value.toISOString().slice(0, 10);
  }
  const str = String(value);
  if (str.includes("T")) return str.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function safeIsoDate(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return value.toISOString();
  }
  const str = String(value);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/**
 * Suggest a default point value for a project/task based on the assigned division.
 *
 *   2 pts — top executive tiers (EVP, President)
 *   1 pt  — standard contributor tiers (VP, NVP, PD, Dir.*, LED, IPP, GLC, etc.)
 *
 * Mapping order matters — first regex match wins. Add more specific patterns
 * before broader ones. Users can always override the suggestion in the form.
 */
export function getDefaultPoints(division: string | undefined | null): number {
  const trimmed = String(division ?? "").trim();
  if (!trimmed) return 1;

  // 2-point tier: top executives
  if (/^EVP\b/i.test(trimmed)) return 2;
  if (/^President$/i.test(trimmed)) return 2;

  // 1-point tier: standard contributors (explicit patterns for clarity).
  // All of these are the same value but listed individually so the reasoning
  // stays auditable when the JCI roster expands.
  if (/^VP\b/i.test(trimmed)) return 1;
  if (/^NVP\b/i.test(trimmed)) return 1;
  if (/^PD\b/i.test(trimmed)) return 1;
  if (/^Dir\./i.test(trimmed)) return 1;
  if (/director/i.test(trimmed)) return 1;
  if (/^IPP$|Immediate Past President/i.test(trimmed)) return 1;
  if (/^GLC$/i.test(trimmed)) return 1;
  if (/^Secretary General$/i.test(trimmed)) return 1;
  if (/^Local Treasur/i.test(trimmed)) return 1;

  return 1;
}

/**
 * Human-readable label for the points tier — used in tooltips/legends.
 */
export function getPointsTierLabel(division: string | undefined | null): string {
  const points = getDefaultPoints(division);
  if (points >= 2) return "Executive (2 pts)";
  return "Contributor (1 pt)";
}
