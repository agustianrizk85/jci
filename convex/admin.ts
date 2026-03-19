import { v, ConvexError } from "convex/values";
import { query, mutation } from "./_generated/server";

/** Admin stats overview */
export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    const users = await ctx.db.query("users").collect();
    const projects = await ctx.db.query("projects").collect();
    const tasks = await ctx.db.query("tasks").collect();
    const surveys = await ctx.db.query("surveys").collect();
    const newsletters = await ctx.db.query("newsletters").collect();
    const comments = await ctx.db.query("comments").collect();
    const divisions = await ctx.db.query("divisions").collect();

    const adminCount = users.filter((u) => u.role === "Admin").length;
    const userCount = users.filter((u) => u.role === "User").length;

    // Division member counts
    const divisionMemberCounts = new Map<string, number>();
    for (const u of users) {
      divisionMemberCounts.set(u.division, (divisionMemberCounts.get(u.division) ?? 0) + 1);
    }

    return {
      tableCounts: {
        users: users.length,
        projects: projects.length,
        tasks: tasks.length,
        surveys: surveys.length,
        newsletters: newsletters.length,
        comments: comments.length,
      },
      roleBreakdown: { admin: adminCount, user: userCount },
      divisions: divisions.map((d) => ({
        _id: d._id,
        name: d.name,
        memberCount: divisionMemberCounts.get(d.name) ?? 0,
      })),
      users: users.map((u) => ({
        _id: u._id,
        name: u.name ?? "Unnamed",
        email: u.email ?? "—",
        role: u.role,
        division: u.division,
        tokenIdentifier: u.tokenIdentifier,
      })),
    };
  },
});

/** Update a user's role (Admin only) */
export const updateUserRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("Admin"), v.literal("User")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    // Prevent removing your own admin role
    if (currentUser._id === args.userId && args.role !== "Admin") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You cannot remove your own admin role" });
    }

    await ctx.db.patch(args.userId, { role: args.role });
  },
});

/** Update a user's division (Admin only) */
export const updateUserDivision = mutation({
  args: {
    userId: v.id("users"),
    division: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    await ctx.db.patch(args.userId, { division: args.division });
  },
});

/** List all divisions */
export const listDivisions = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("divisions").collect();
  },
});

/** Add a new division */
export const addDivision = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    // Check for duplicate
    const existing = await ctx.db
      .query("divisions")
      .withIndex("by_name", (q) => q.eq("name", args.name.trim()))
      .first();

    if (existing) {
      throw new ConvexError({ code: "CONFLICT", message: `Division "${args.name.trim()}" already exists` });
    }

    return await ctx.db.insert("divisions", { name: args.name.trim() });
  },
});

/** Remove a division */
export const removeDivision = mutation({
  args: { divisionId: v.id("divisions") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    const division = await ctx.db.get(args.divisionId);
    if (!division) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Division not found" });
    }

    // Check if members are in this division
    const membersInDivision = await ctx.db
      .query("users")
      .withIndex("by_division", (q) => q.eq("division", division.name))
      .collect();

    if (membersInDivision.length > 0) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: `Cannot delete "${division.name}" — ${membersInDivision.length} member(s) are still assigned to it`,
      });
    }

    await ctx.db.delete(args.divisionId);
  },
});

/** Bulk delete data by table (Admin only, for maintenance) */
export const purgeTable = mutation({
  args: {
    table: v.union(
      v.literal("comments"),
      v.literal("activityLogs"),
      v.literal("surveys"),
      v.literal("newsletters"),
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required" });
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!currentUser || currentUser.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
    }

    const docs = await ctx.db.query(args.table).collect();
    for (const doc of docs) {
      await ctx.db.delete(doc._id);
    }
    return docs.length;
  },
});
