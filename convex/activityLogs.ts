import { v, ConvexError } from "convex/values";
import { query, mutation } from "./_generated/server";

/** List activity logs for a specific task, newest first */
export const listByTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("activityLogs")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect()
      .then((logs) => logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  },
});

/** Log an activity for a task (called from mutations) */
export const create = mutation({
  args: {
    taskId: v.id("tasks"),
    action: v.string(),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    await ctx.db.insert("activityLogs", {
      taskId: args.taskId,
      actorName: user?.name ?? identity.name ?? "Unknown",
      action: args.action,
      detail: args.detail,
      createdAt: new Date().toISOString(),
    });
  },
});
