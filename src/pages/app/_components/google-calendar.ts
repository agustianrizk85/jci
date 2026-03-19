/**
 * Generates a Google Calendar "Add Event" URL.
 * When opened, it pre-fills a new event in the user's Google Calendar.
 *
 * Docs: https://support.google.com/calendar/answer/41207
 */

type CalendarEventParams = {
  title: string;
  startDate: string; // ISO 8601 string
  endDate: string; // ISO 8601 string
  description?: string;
  allDay?: boolean;
};

/** Convert ISO date string to Google Calendar date format */
function toGoogleDate(iso: string, allDay: boolean): string {
  const d = new Date(iso);
  if (allDay) {
    // All-day format: YYYYMMDD
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  }
  // Timed format: YYYYMMDDTHHMMSSZ
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Add one day to an all-day end date (Google Calendar uses exclusive end) */
function addOneDay(iso: string): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString();
}

export function buildGoogleCalendarUrl({
  title,
  startDate,
  endDate,
  description,
  allDay = true,
}: CalendarEventParams): string {
  const base = "https://calendar.google.com/calendar/render";
  const params = new URLSearchParams();
  params.set("action", "TEMPLATE");
  params.set("text", title);

  // For all-day events, Google Calendar treats end date as exclusive
  const adjustedEnd = allDay ? addOneDay(endDate) : endDate;

  const start = toGoogleDate(startDate, allDay);
  const end = toGoogleDate(adjustedEnd, allDay);
  params.set("dates", `${start}/${end}`);

  if (description) {
    params.set("details", description);
  }

  return `${base}?${params.toString()}`;
}

/** Build a Google Calendar URL for a project */
export function projectToCalendarUrl(project: {
  name: string;
  ownerName: string;
  division: string;
  startDate: string;
  endDate: string;
  status: string;
}): string {
  const description = [
    `JCI Jakarta 2026 — ${project.division}`,
    `Owner: ${project.ownerName}`,
    `Status: ${project.status.replace("_", " ")}`,
  ].join("\n");

  return buildGoogleCalendarUrl({
    title: `[JCI] ${project.name}`,
    startDate: project.startDate,
    endDate: project.endDate,
    description,
    allDay: true,
  });
}

/** Build a Google Calendar URL for a task (uses deadline as a single-day event) */
export function taskToCalendarUrl(task: {
  taskCode: string;
  title: string;
  picName: string;
  division: string;
  deadline: string;
  projectName?: string;
  priority: string;
}): string {
  const lines = [
    `JCI Jakarta 2026 — ${task.division}`,
    `Task: ${task.taskCode}`,
    `PIC: ${task.picName}`,
    `Priority: ${task.priority}`,
  ];
  if (task.projectName) {
    lines.push(`Project: ${task.projectName}`);
  }

  return buildGoogleCalendarUrl({
    title: `[JCI] ${task.title} — Deadline`,
    startDate: task.deadline,
    endDate: task.deadline,
    description: lines.join("\n"),
    allDay: true,
  });
}
