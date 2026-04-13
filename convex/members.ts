import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const usersWithAvatars = await Promise.all(
      users.map(async (user) => {
        const avatarUrl = user.avatarStorageId
          ? await ctx.storage.getUrl(user.avatarStorageId)
          : null;
        return { ...user, avatarUrl };
      }),
    );
    return usersWithAvatars;
  },
});

export const getByDivision = query({
  args: { division: v.string() },
  handler: async (ctx, args) => {
    const users = await ctx.db
      .query("users")
      .withIndex("by_division", (q) => q.eq("division", args.division))
      .collect();
    const usersWithAvatars = await Promise.all(
      users.map(async (user) => {
        const avatarUrl = user.avatarStorageId
          ? await ctx.storage.getUrl(user.avatarStorageId)
          : null;
        return { ...user, avatarUrl };
      }),
    );
    return usersWithAvatars;
  },
});

export const updateProfile = mutation({
  args: {
    userId: v.id("users"),
    name: v.optional(v.string()),
    division: v.optional(v.string()),
    role: v.optional(v.union(v.literal("Admin"), v.literal("User"))),
    avatarStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }

    // Check requesting user is admin or editing own profile
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!currentUser) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }

    const isAdmin = currentUser.role === "Admin";
    const isOwnProfile = currentUser._id === args.userId;

    if (!isAdmin && !isOwnProfile) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Only admins can edit other profiles",
      });
    }

    const updates: Record<string, unknown> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.avatarStorageId !== undefined)
      updates.avatarStorageId = args.avatarStorageId;

    // Only admins can change role and division
    if (isAdmin) {
      if (args.division !== undefined) updates.division = args.division;
      if (args.role !== undefined) updates.role = args.role;
    }

    await ctx.db.patch(args.userId, updates);
  },
});

export const addMember = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    division: v.string(),
    role: v.union(v.literal("Admin"), v.literal("User")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Only admins can add members",
      });
    }

    // Check for duplicate email
    if (args.email.trim()) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", args.email.trim()))
        .first();
      if (existing) {
        throw new ConvexError({
          code: "CONFLICT",
          message: `A member with email "${args.email.trim()}" already exists`,
        });
      }
    }

    // Create pre-seeded user with pending token (linked on first login)
    return await ctx.db.insert("users", {
      name: args.name.trim(),
      email: args.email.trim(),
      division: args.division,
      role: args.role,
      tokenIdentifier: `pending:${args.email.trim()}`,
    });
  },
});

export const deleteMember = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Only admins can delete members",
      });
    }

    // Cannot delete yourself
    if (currentUser._id === args.userId) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: "You cannot delete your own account",
      });
    }

    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Member not found",
      });
    }

    // Delete avatar from storage if exists
    if (target.avatarStorageId) {
      await ctx.storage.delete(target.avatarStorageId);
    }

    await ctx.db.delete(args.userId);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }
    return await ctx.storage.generateUploadUrl();
  },
});
