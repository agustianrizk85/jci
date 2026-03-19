import { query } from "./_generated/server";

/** Aggregated KPI metrics for the performance dashboard */
export const getMetrics = query({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").collect();
    const projects = await ctx.db.query("projects").collect();
    const users = await ctx.db.query("users").collect();

    // ── Overall scorecards ──
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "complete").length;
    const totalProjects = projects.length;
    const completedProjects = projects.filter((p) => p.status === "completed").length;
    const lpjSubmitted = tasks.filter((t) => t.lpjSubmitted).length;
    const totalBudget = tasks.reduce((s, t) => s + t.budget, 0);
    const totalRealization = tasks.reduce((s, t) => s + t.budgetRealization, 0);
    const totalAttendees = tasks.reduce((s, t) => s + (t.attendeeCount ?? 0), 0);

    // ── Task completion by division ──
    const divMap = new Map<string, { total: number; completed: number; budget: number; realization: number; attendees: number }>();
    for (const t of tasks) {
      const e = divMap.get(t.division) ?? { total: 0, completed: 0, budget: 0, realization: 0, attendees: 0 };
      e.total += 1;
      if (t.status === "complete") e.completed += 1;
      e.budget += t.budget;
      e.realization += t.budgetRealization;
      e.attendees += t.attendeeCount ?? 0;
      divMap.set(t.division, e);
    }
    const byDivision = Array.from(divMap.entries())
      .map(([name, d]) => ({
        name,
        total: d.total,
        completed: d.completed,
        completionRate: d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0,
        budget: d.budget,
        realization: d.realization,
        attendees: d.attendees,
      }))
      .sort((a, b) => b.total - a.total);

    // ── Member performance leaderboard ──
    const memberMap = new Map<string, { tasks: number; completed: number; lpjDone: number; budget: number; realization: number; attendees: number }>();
    for (const t of tasks) {
      const e = memberMap.get(t.picName) ?? { tasks: 0, completed: 0, lpjDone: 0, budget: 0, realization: 0, attendees: 0 };
      e.tasks += 1;
      if (t.status === "complete") e.completed += 1;
      if (t.lpjSubmitted) e.lpjDone += 1;
      e.budget += t.budget;
      e.realization += t.budgetRealization;
      e.attendees += t.attendeeCount ?? 0;
      memberMap.set(t.picName, e);
    }
    const memberLeaderboard = Array.from(memberMap.entries())
      .map(([name, m]) => ({
        name,
        tasks: m.tasks,
        completed: m.completed,
        completionRate: m.tasks > 0 ? Math.round((m.completed / m.tasks) * 100) : 0,
        lpjDone: m.lpjDone,
        lpjRate: m.tasks > 0 ? Math.round((m.lpjDone / m.tasks) * 100) : 0,
        budget: m.budget,
        realization: m.realization,
        attendees: m.attendees,
      }))
      .sort((a, b) => b.completed - a.completed || b.tasks - a.tasks);

    // ── Task priority breakdown ──
    const priorityCounts = { high: 0, medium: 0, low: 0 };
    for (const t of tasks) {
      priorityCounts[t.priority] += 1;
    }

    // ── Monthly activity (tasks by deadline month) ──
    const monthlyActivity = Array.from({ length: 12 }, (_, i) => ({
      month: i,
      tasks: 0,
      completed: 0,
      budget: 0,
      realization: 0,
    }));
    for (const t of tasks) {
      const m = new Date(t.deadline).getMonth();
      monthlyActivity[m].tasks += 1;
      if (t.status === "complete") monthlyActivity[m].completed += 1;
      monthlyActivity[m].budget += t.budget;
      monthlyActivity[m].realization += t.budgetRealization;
    }

    return {
      scorecards: {
        totalTasks,
        completedTasks,
        taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        totalProjects,
        completedProjects,
        projectCompletionRate: totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0,
        lpjSubmitted,
        lpjRate: totalTasks > 0 ? Math.round((lpjSubmitted / totalTasks) * 100) : 0,
        totalBudget,
        totalRealization,
        budgetUtilization: totalBudget > 0 ? Math.round((totalRealization / totalBudget) * 100) : 0,
        totalAttendees,
        totalMembers: users.length,
      },
      byDivision,
      memberLeaderboard,
      priorityCounts,
      monthlyActivity,
    };
  },
});
