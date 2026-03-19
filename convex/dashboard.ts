import { query } from "./_generated/server";

/** Dashboard overview data — quick scorecards, upcoming deadlines, recent activity, and status breakdowns */
export const getOverview = query({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").collect();
    const projects = await ctx.db.query("projects").collect();
    const users = await ctx.db.query("users").collect();
    const surveys = await ctx.db.query("surveys").collect();

    const now = new Date().toISOString();

    // ── Scorecards ──
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "complete").length;
    const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
    const totalProjects = projects.length;
    const completedProjects = projects.filter((p) => p.status === "completed").length;
    const inProgressProjects = projects.filter((p) => p.status === "in_progress").length;
    const totalBudget = tasks.reduce((s, t) => s + t.budget, 0);
    const totalRealization = tasks.reduce((s, t) => s + t.budgetRealization, 0);
    const lpjSubmitted = tasks.filter((t) => t.lpjSubmitted).length;
    const totalMembers = users.length;
    const totalSurveys = surveys.length;

    // ── Upcoming deadlines (next 5 tasks by deadline, not completed/cancelled) ──
    const upcomingTasks = tasks
      .filter((t) => t.status !== "complete" && t.status !== "cancelled" && t.deadline >= now.slice(0, 10))
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 5)
      .map((t) => ({
        _id: t._id,
        taskCode: t.taskCode,
        title: t.title,
        deadline: t.deadline,
        status: t.status,
        priority: t.priority,
        picName: t.picName,
        division: t.division,
      }));

    // ── Overdue tasks ──
    const overdueTasks = tasks.filter(
      (t) => t.status !== "complete" && t.status !== "cancelled" && t.deadline < now.slice(0, 10),
    );

    // ── Upcoming projects (next 5 by start date, not completed/cancelled) ──
    const upcomingProjects = projects
      .filter((p) => p.status !== "completed" && p.status !== "cancelled")
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 5)
      .map((p) => ({
        _id: p._id,
        name: p.name,
        ownerName: p.ownerName,
        division: p.division,
        startDate: p.startDate,
        endDate: p.endDate,
        status: p.status,
      }));

    // ── Task status breakdown ──
    const taskStatusBreakdown = {
      complete: completedTasks,
      in_progress: inProgressTasks,
      pending: tasks.filter((t) => t.status === "pending").length,
      cancelled: tasks.filter((t) => t.status === "cancelled").length,
    };

    // ── Project status breakdown ──
    const projectStatusBreakdown = {
      completed: completedProjects,
      in_progress: inProgressProjects,
      planned: projects.filter((p) => p.status === "planned").length,
      cancelled: projects.filter((p) => p.status === "cancelled").length,
    };

    // ── Division workload ──
    const divMap = new Map<string, { tasks: number; completed: number; budget: number; realization: number }>();
    for (const t of tasks) {
      const e = divMap.get(t.division) ?? { tasks: 0, completed: 0, budget: 0, realization: 0 };
      e.tasks += 1;
      if (t.status === "complete") e.completed += 1;
      e.budget += t.budget;
      e.realization += t.budgetRealization;
      divMap.set(t.division, e);
    }
    const divisionWorkload = Array.from(divMap.entries())
      .map(([name, d]) => ({
        name,
        tasks: d.tasks,
        completed: d.completed,
        completionRate: d.tasks > 0 ? Math.round((d.completed / d.tasks) * 100) : 0,
        budget: d.budget,
        realization: d.realization,
      }))
      .sort((a, b) => b.tasks - a.tasks);

    // ── Recent activity (5 most recently created tasks) ──
    const recentTasks = [...tasks]
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 5)
      .map((t) => ({
        _id: t._id,
        taskCode: t.taskCode,
        title: t.title,
        status: t.status,
        priority: t.priority,
        picName: t.picName,
        division: t.division,
        createdAt: new Date(t._creationTime).toISOString(),
      }));

    return {
      scorecards: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        totalProjects,
        completedProjects,
        inProgressProjects,
        projectCompletionRate: totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0,
        totalBudget,
        totalRealization,
        budgetUtilization: totalBudget > 0 ? Math.round((totalRealization / totalBudget) * 100) : 0,
        lpjSubmitted,
        lpjRate: totalTasks > 0 ? Math.round((lpjSubmitted / totalTasks) * 100) : 0,
        totalMembers,
        totalSurveys,
        overdueTasks: overdueTasks.length,
      },
      upcomingTasks,
      upcomingProjects,
      taskStatusBreakdown,
      projectStatusBreakdown,
      divisionWorkload,
      recentTasks,
    };
  },
});
