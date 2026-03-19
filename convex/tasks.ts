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
    return await ctx.db.insert("tasks", args);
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
    const { taskId, ...updates } = args;
    const filteredUpdates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) filteredUpdates[key] = value;
    }
    await ctx.db.patch(taskId, filteredUpdates);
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
