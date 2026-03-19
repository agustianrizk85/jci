import { query } from "./_generated/server";

/**
 * Aggregated financial data for RAB (budget) vs LPJ (realization) dashboard.
 * Pulls from tasks table which already has budget, budgetRealization, and lpj fields.
 */
export const getSummary = query({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").collect();
    const projects = await ctx.db.query("projects").collect();

    // Overall totals
    const totalBudget = tasks.reduce((sum, t) => sum + t.budget, 0);
    const totalRealization = tasks.reduce((sum, t) => sum + t.budgetRealization, 0);
    const lpjSubmittedCount = tasks.filter((t) => t.lpjSubmitted).length;
    const lpjPendingCount = tasks.filter((t) => !t.lpjSubmitted && t.status === "complete").length;

    // By division
    const divisionMap = new Map<string, { budget: number; realization: number; taskCount: number }>();
    for (const t of tasks) {
      const entry = divisionMap.get(t.division) ?? { budget: 0, realization: 0, taskCount: 0 };
      entry.budget += t.budget;
      entry.realization += t.budgetRealization;
      entry.taskCount += 1;
      divisionMap.set(t.division, entry);
    }
    const byDivision = Array.from(divisionMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.budget - a.budget);

    // By project
    const projectMap = new Map<string, { budget: number; realization: number; taskCount: number }>();
    for (const t of tasks) {
      const pName = t.projectName ?? "Unassigned";
      const entry = projectMap.get(pName) ?? { budget: 0, realization: 0, taskCount: 0 };
      entry.budget += t.budget;
      entry.realization += t.budgetRealization;
      entry.taskCount += 1;
      projectMap.set(pName, entry);
    }
    const byProject = Array.from(projectMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.budget - a.budget);

    // Task-level LPJ details
    const lpjDetails = tasks.map((t) => ({
      _id: t._id,
      taskCode: t.taskCode,
      title: t.title,
      projectName: t.projectName ?? "Unassigned",
      division: t.division,
      picName: t.picName,
      budget: t.budget,
      budgetRealization: t.budgetRealization,
      status: t.status,
      lpjSubmitted: t.lpjSubmitted,
      lpjSubmittedDate: t.lpjSubmittedDate,
    }));

    return {
      totalBudget,
      totalRealization,
      totalTasks: tasks.length,
      totalProjects: projects.length,
      lpjSubmittedCount,
      lpjPendingCount,
      byDivision,
      byProject,
      lpjDetails,
    };
  },
});
