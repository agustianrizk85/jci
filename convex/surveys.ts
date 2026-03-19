import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("surveys").collect();
  },
});

export const getByProject = query({
  args: { projectName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("surveys")
      .withIndex("by_project_name", (q) => q.eq("projectName", args.projectName))
      .collect();
  },
});

/** Aggregated ratings per project */
export const getSummary = query({
  args: {},
  handler: async (ctx) => {
    const surveys = await ctx.db.query("surveys").collect();
    const projects = await ctx.db.query("projects").collect();

    const projectMap = new Map<string, { count: number; totalRating: number }>();
    for (const s of surveys) {
      const entry = projectMap.get(s.projectName) ?? { count: 0, totalRating: 0 };
      entry.count += 1;
      entry.totalRating += s.overallRating;
      projectMap.set(s.projectName, entry);
    }

    const projectNames = projects.map((p) => p.name).sort();
    const summaries = projectNames.map((name) => {
      const entry = projectMap.get(name);
      return {
        projectName: name,
        responseCount: entry?.count ?? 0,
        avgRating: entry && entry.count > 0 ? entry.totalRating / entry.count : 0,
      };
    });

    return {
      totalResponses: surveys.length,
      projectNames,
      summaries,
      recentSurveys: surveys
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        .slice(0, 20),
    };
  },
});

export const create = mutation({
  args: {
    projectName: v.string(),
    respondentName: v.string(),
    overallRating: v.number(),
    feedback: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    return await ctx.db.insert("surveys", {
      ...args,
      submittedAt: new Date().toISOString(),
    });
  },
});

export const remove = mutation({
  args: { surveyId: v.id("surveys") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    await ctx.db.delete(args.surveyId);
  },
});
