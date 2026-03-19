import { query } from "./_generated/server";

/** Get all projects sorted by start date for the roadmap view */
export const getTimeline = query({
  args: {},
  handler: async (ctx) => {
    const projects = await ctx.db.query("projects").collect();
    // Sort by startDate ascending
    return projects.sort((a, b) => a.startDate.localeCompare(b.startDate));
  },
});
