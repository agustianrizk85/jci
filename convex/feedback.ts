import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

/**
 * Send anonymous feedback to another member.
 * Cannot send feedback to yourself.
 */
export const send = mutation({
  args: {
    toUserId: v.id("users"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }

    if (currentUser._id === args.toUserId) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You cannot send feedback to yourself" });
    }

    const target = await ctx.db.get(args.toUserId);
    if (!target) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Target member not found" });
    }

    return await ctx.db.insert("anonymousFeedback", {
      fromUserId: currentUser._id,
      toUserId: args.toUserId,
      message: args.message.trim(),
      createdAt: new Date().toISOString(),
    });
  },
});

/**
 * Get feedback you received (anonymous - no sender info exposed).
 */
export const listReceived = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }

    const feedback = await ctx.db
      .query("anonymousFeedback")
      .withIndex("by_to_user", (q) => q.eq("toUserId", currentUser._id))
      .order("desc")
      .collect();

    // Return WITHOUT sender identity - only message, reply, and timestamps
    return feedback.map((f) => ({
      _id: f._id,
      message: f.message,
      reply: f.reply,
      repliedAt: f.repliedAt,
      createdAt: f.createdAt,
    }));
  },
});

/**
 * Reply to feedback you received. Only the recipient can reply.
 */
export const reply = mutation({
  args: {
    feedbackId: v.id("anonymousFeedback"),
    reply: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }

    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Feedback not found" });
    }

    // Only the recipient can reply
    if (feedback.toUserId !== currentUser._id) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Only the recipient can reply to feedback" });
    }

    await ctx.db.patch(args.feedbackId, {
      reply: args.reply.trim(),
      repliedAt: new Date().toISOString(),
    });
  },
});

/**
 * Get feedback you sent with replies.
 * Shows recipient name + their reply, but keeps your identity hidden from them.
 */
export const listSent = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }

    const feedback = await ctx.db
      .query("anonymousFeedback")
      .withIndex("by_from_user", (q) => q.eq("fromUserId", currentUser._id))
      .order("desc")
      .collect();

    // Enrich with recipient name so sender can see who they sent to
    return await Promise.all(
      feedback.map(async (f) => {
        const recipient = await ctx.db.get(f.toUserId);
        return {
          _id: f._id,
          recipientName: recipient?.name ?? "Unknown",
          message: f.message,
          reply: f.reply,
          repliedAt: f.repliedAt,
          createdAt: f.createdAt,
        };
      }),
    );
  },
});
