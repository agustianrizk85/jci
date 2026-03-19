import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

const PROJECT_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;
const TASK_STATUSES = ["pending", "in_progress", "complete", "cancelled"] as const;
const TASK_PRIORITIES = ["high", "medium", "low"] as const;

type ProjectStatus = (typeof PROJECT_STATUSES)[number];
type TaskStatus = (typeof TASK_STATUSES)[number];
type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** Bulk import projects from parsed CSV data */
export const bulkImportProjects = mutation({
  args: {
    rows: v.array(
      v.object({
        name: v.string(),
        ownerName: v.string(),
        division: v.string(),
        startDate: v.string(),
        endDate: v.string(),
        status: v.string(),
      }),
    ),
  },
  handler: async (ctx, args): Promise<{ imported: number; errors: string[] }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const errors: string[] = [];
    let imported = 0;

    for (let i = 0; i < args.rows.length; i++) {
      const row = args.rows[i];
      const rowNum = i + 2; // +2 for 0-index and header row

      // Validate status
      const status = row.status.toLowerCase().replace(/\s+/g, "_") as ProjectStatus;
      if (!PROJECT_STATUSES.includes(status)) {
        errors.push(`Row ${rowNum}: Invalid status "${row.status}". Use: planned, in_progress, completed, cancelled`);
        continue;
      }

      // Validate dates
      if (!row.startDate || !row.endDate) {
        errors.push(`Row ${rowNum}: Missing start or end date`);
        continue;
      }

      // Normalize dates to ISO
      const startDate = row.startDate.includes("T") ? row.startDate : `${row.startDate}T00:00:00.000Z`;
      const endDate = row.endDate.includes("T") ? row.endDate : `${row.endDate}T00:00:00.000Z`;

      await ctx.db.insert("projects", {
        name: row.name.trim(),
        ownerName: row.ownerName.trim(),
        division: row.division.trim(),
        startDate,
        endDate,
        status,
      });
      imported++;
    }

    return { imported, errors };
  },
});

/** Bulk import tasks from parsed CSV data */
export const bulkImportTasks = mutation({
  args: {
    rows: v.array(
      v.object({
        taskCode: v.string(),
        title: v.string(),
        projectName: v.optional(v.string()),
        division: v.string(),
        status: v.string(),
        priority: v.string(),
        deadline: v.string(),
        picName: v.string(),
        budget: v.number(),
        budgetRealization: v.number(),
        note: v.optional(v.string()),
        attendeeCount: v.optional(v.number()),
        lpjSubmitted: v.boolean(),
      }),
    ),
  },
  handler: async (ctx, args): Promise<{ imported: number; errors: string[] }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    const actorName = user?.name ?? identity.name ?? "Unknown";

    const errors: string[] = [];
    let imported = 0;

    for (let i = 0; i < args.rows.length; i++) {
      const row = args.rows[i];
      const rowNum = i + 2;

      // Validate status
      const status = row.status.toLowerCase().replace(/\s+/g, "_") as TaskStatus;
      if (!TASK_STATUSES.includes(status)) {
        errors.push(`Row ${rowNum}: Invalid status "${row.status}". Use: pending, in_progress, complete, cancelled`);
        continue;
      }

      // Validate priority
      const priority = row.priority.toLowerCase() as TaskPriority;
      if (!TASK_PRIORITIES.includes(priority)) {
        errors.push(`Row ${rowNum}: Invalid priority "${row.priority}". Use: high, medium, low`);
        continue;
      }

      // Normalize deadline
      const deadline = row.deadline.includes("T") ? row.deadline : `${row.deadline}T00:00:00.000Z`;

      const taskId = await ctx.db.insert("tasks", {
        taskCode: row.taskCode.trim(),
        title: row.title.trim(),
        projectName: row.projectName?.trim() || undefined,
        division: row.division.trim(),
        status,
        priority,
        deadline,
        picName: row.picName.trim(),
        budget: row.budget,
        budgetRealization: row.budgetRealization,
        note: row.note?.trim() || undefined,
        attendeeCount: row.attendeeCount ?? undefined,
        lpjSubmitted: row.lpjSubmitted,
      });

      // Log activity
      await ctx.db.insert("activityLogs", {
        taskId,
        actorName,
        action: "created",
        detail: `Imported task "${row.title}" via CSV`,
        createdAt: new Date().toISOString(),
      });

      imported++;
    }

    return { imported, errors };
  },
});
