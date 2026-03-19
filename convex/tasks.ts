import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("tasks").collect();
  },
});

export const getByPic = query({
  args: { picName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_pic_name", (q) => q.eq("picName", args.picName))
      .collect();
  },
});

export const create = mutation({
  args: {
    taskCode: v.string(),
    title: v.string(),
    projectName: v.optional(v.string()),
    division: v.string(),
    status: v.union(
      v.literal("complete"),
      v.literal("in_progress"),
      v.literal("pending"),
      v.literal("cancelled"),
    ),
    priority: v.union(v.literal("high"), v.literal("medium"), v.literal("low")),
    deadline: v.string(),
    picName: v.string(),
    budget: v.number(),
    budgetRealization: v.number(),
    note: v.optional(v.string()),
    attendeeCount: v.optional(v.number()),
    lpjSubmitted: v.boolean(),
    lpjSubmittedDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    const actorName = user?.name ?? identity.name ?? "Unknown";

    const taskId = await ctx.db.insert("tasks", args);

    await ctx.db.insert("activityLogs", {
      taskId,
      actorName,
      action: "created",
      detail: `Created task "${args.title}"`,
      createdAt: new Date().toISOString(),
    });

    return taskId;
  },
});

export const update = mutation({
  args: {
    taskId: v.id("tasks"),
    title: v.optional(v.string()),
    projectName: v.optional(v.string()),
    division: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("complete"),
        v.literal("in_progress"),
        v.literal("pending"),
        v.literal("cancelled"),
      ),
    ),
    priority: v.optional(
      v.union(v.literal("high"), v.literal("medium"), v.literal("low")),
    ),
    deadline: v.optional(v.string()),
    picName: v.optional(v.string()),
    budget: v.optional(v.number()),
    budgetRealization: v.optional(v.number()),
    note: v.optional(v.string()),
    attendeeCount: v.optional(v.number()),
    lpjSubmitted: v.optional(v.boolean()),
    lpjSubmittedDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    const actorName = user?.name ?? identity.name ?? "Unknown";

    const existing = await ctx.db.get(args.taskId);
    if (!existing) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Task not found" });
    }

    const { taskId, ...updates } = args;
    const filteredUpdates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) filteredUpdates[key] = value;
    }
    await ctx.db.patch(taskId, filteredUpdates);

    // Log field changes as activity
    const FIELD_LABELS: Record<string, string> = {
      title: "Title", status: "Status", priority: "Priority", picName: "PIC",
      division: "Division", deadline: "Deadline", budget: "Budget",
      budgetRealization: "Realization", lpjSubmitted: "LPJ", projectName: "Project",
      note: "Notes", attendeeCount: "Attendees",
    };
    const changes: string[] = [];
    for (const [key, value] of Object.entries(filteredUpdates)) {
      const label = FIELD_LABELS[key] ?? key;
      const oldVal = (existing as Record<string, unknown>)[key];
      if (oldVal !== value) {
        changes.push(`${label}: ${String(oldVal ?? "—")} → ${String(value)}`);
      }
    }
    if (changes.length > 0) {
      await ctx.db.insert("activityLogs", {
        taskId,
        actorName,
        action: "updated",
        detail: changes.join(", "),
        createdAt: new Date().toISOString(),
      });
    }
  },
});

export const remove = mutation({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    await ctx.db.delete(args.taskId);
  },
});
