import { v, ConvexError } from "convex/values";
import { query, mutation } from "./_generated/server";

/** List comments for a specific task, newest first */
export const listByTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect()
      .then((comments) => comments.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  },
});

/** Add a comment to a task */
export const create = mutation({
  args: {
    taskId: v.id("tasks"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in to comment" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    const authorName = user?.name ?? identity.name ?? "Unknown";
    const now = new Date().toISOString();

    await ctx.db.insert("comments", {
      taskId: args.taskId,
      authorName,
      authorTokenIdentifier: identity.tokenIdentifier,
      body: args.body.trim(),
      createdAt: now,
    });

    // Also log the activity
    await ctx.db.insert("activityLogs", {
      taskId: args.taskId,
      actorName: authorName,
      action: "comment",
      detail: args.body.trim().length > 80 ? args.body.trim().slice(0, 80) + "…" : args.body.trim(),
      createdAt: now,
    });
  },
});

/** Delete a comment (author or admin only) */
export const remove = mutation({
  args: { commentId: v.id("comments") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }

    const comment = await ctx.db.get(args.commentId);
    if (!comment) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Comment not found" });
    }

    // Check ownership or admin
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    const isOwner = comment.authorTokenIdentifier === identity.tokenIdentifier;
    const isAdmin = user?.role === "Admin";

    if (!isOwner && !isAdmin) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You can only delete your own comments" });
    }

    await ctx.db.delete(args.commentId);
  },
});
