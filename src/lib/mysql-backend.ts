import {
  bulkCreateMysqlRows,
  createMysqlRow,
  deleteMysqlRow,
  getMysqlRow,
  getMysqlRowOrNull,
  listMysqlRows,
  mysqlStorageUrl,
  mysqlUploadUrl,
  updateMysqlRow,
  type DatabaseTable,
} from "@/lib/mysql-api.ts";
import { ConvexError } from "convex/values";

function userError(code: string, message: string): never {
  throw new ConvexError({ code, message });
}

type AuthState = {
  user?: {
    profile?: {
      email?: string;
      name?: string;
      sub?: string;
      picture?: string;
    };
  } | null;
};

type Row = Record<string, any>;

const fnSymbol = Symbol.for("functionName");
const refreshEvent = "mysql-backend-refresh";
const queryCache = new Map<string, { value: unknown; expiresAt: number }>();
const queryInflight = new Map<string, Promise<unknown>>();
const tableCache = new Map<DatabaseTable, { value: Row[]; expiresAt: number }>();
const tableInflight = new Map<DatabaseTable, Promise<Row[]>>();
const queryCacheMs = 30_000;

export function subscribeBackendRefresh(callback: () => void) {
  window.addEventListener(refreshEvent, callback);
  return () => window.removeEventListener(refreshEvent, callback);
}

function refresh() {
  queryCache.clear();
  queryInflight.clear();
  tableCache.clear();
  tableInflight.clear();
  window.dispatchEvent(new Event(refreshEvent));
}

export function getBackendFunctionName(functionRef: unknown) {
  if (typeof functionRef === "string") return functionRef;
  if (functionRef && typeof functionRef === "object") {
    return (functionRef as Record<symbol, string>)[fnSymbol];
  }
  return undefined;
}

function normalize(row: Row): Row {
  const numericColumns = [
    "budget",
    "budgetRealization",
    "budgetPlan",
    "budgetActual",
    "attendeeCount",
    "overallRating",
    "points",
    "year",
  ];
  const normalized = {
    ...row,
    _id: row._id ?? row.id,
    _creationTime: row._creationTime ?? toTime(row.createdAt),
  };

  for (const column of numericColumns) {
    if (column in normalized) {
      normalized[column] = Number(normalized[column] ?? 0);
      if (!Number.isFinite(normalized[column])) normalized[column] = 0;
    }
  }

  for (const boolColumn of ["lpjSubmitted", "isActive", "isArchived"]) {
    if (boolColumn in normalized) {
      normalized[boolColumn] =
        normalized[boolColumn] === true ||
        normalized[boolColumn] === 1 ||
        normalized[boolColumn] === "1";
    }
  }

  return normalized;
}

function withAvatarUrl(user: Row): Row {
  return {
    ...user,
    avatarUrl: mysqlStorageUrl(user.avatarStorageId),
  };
}

function withNewsletterUrls(newsletter: Row): Row {
  const pageImageIds = Array.isArray(newsletter.pageImageIds)
    ? newsletter.pageImageIds
    : [];
  return {
    ...newsletter,
    coverUrl: mysqlStorageUrl(newsletter.coverImageId),
    pageUrls: pageImageIds.map((id: string) => ({
      storageId: id,
      url: mysqlStorageUrl(id),
    })),
  };
}

function withLpjTaskDetails(report: Row, tasks: Row[]): Row {
  const task = tasks.find((item) => item._id === report.taskId);
  const supportingImageIds = Array.isArray(report.supportingImageIds)
    ? report.supportingImageIds
    : [];
  return {
    ...report,
    taskCode: task?.taskCode ?? "-",
    taskTitle: task?.title ?? "Unknown Task",
    division: task?.division ?? "-",
    picName: task?.picName ?? "-",
    projectName: task?.projectName ?? "-",
    supportingImages: supportingImageIds.map((id: string) => ({
      storageId: id,
      url: mysqlStorageUrl(id),
    })),
  };
}

function emptyTaskStatusBreakdown() {
  return {
    complete: 0,
    in_progress: 0,
    pending: 0,
    cancelled: 0,
  };
}

function emptyProjectStatusBreakdown() {
  return {
    completed: 0,
    in_progress: 0,
    planned: 0,
    cancelled: 0,
  };
}

function toTime(value: unknown) {
  if (!value) return Date.now();
  const time = new Date(String(value)).getTime();
  return Number.isFinite(time) ? time : Date.now();
}

function resolveId(input: Row): string {
  const candidate =
    input?.id ??
    input?._id ??
    input?.projectId ??
    input?.taskId ??
    input?.commentId ??
    input?.newsletterId ??
    input?.reportId ??
    input?.feedbackId ??
    input?.surveyId ??
    input?.divisionId ??
    input?.userId ??
    input?.memberId ??
    input?.contactId ??
    input?.weightId ??
    input?.periodId ??
    input?.assigneeId;
  if (candidate == null || candidate === "undefined") {
    throw new Error("Missing record id in mutation payload");
  }
  return String(candidate);
}

async function list(table: DatabaseTable) {
  const cached = tableCache.get(table);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const inflight = tableInflight.get(table);
  if (inflight) {
    return inflight;
  }

  const promise = listMysqlRows<Row>(table)
    .then((rows) => rows.map(normalize))
    .then((rows) => {
      tableCache.set(table, {
        value: rows,
        expiresAt: Date.now() + queryCacheMs,
      });
      tableInflight.delete(table);
      return rows;
    })
    .catch((error) => {
      tableInflight.delete(table);
      throw error;
    });

  tableInflight.set(table, promise);
  return promise;
}

function herculesTokenIdentifier(sub: string): string {
  return `https://hercules.app|${sub}`;
}

async function currentUser(auth?: AuthState) {
  const users = await list("users");
  const profile = auth?.user?.profile;
  const email = profile?.email?.toLowerCase();
  if (!email) return null;

  const matchedByEmail = users.find(
    (user) => String(user.email ?? "").toLowerCase() === email,
  );
  if (matchedByEmail) {
    const expectedToken = profile?.sub
      ? herculesTokenIdentifier(profile.sub)
      : null;
    if (
      expectedToken &&
      matchedByEmail.tokenIdentifier !== expectedToken &&
      String(matchedByEmail.tokenIdentifier ?? "").startsWith("pending:")
    ) {
      const updated = await updateMysqlRow<Row>("users", matchedByEmail._id, {
        tokenIdentifier: expectedToken,
      });
      tableCache.delete("users");
      return withAvatarUrl(normalize(updated));
    }
    return withAvatarUrl(matchedByEmail);
  }

  const matchedByToken = profile?.sub
    ? users.find((user) =>
        String(user.tokenIdentifier ?? "").includes(profile.sub ?? ""),
      )
    : undefined;
  if (matchedByToken) return withAvatarUrl(matchedByToken);

  const divisions = await list("divisions");
  const fallbackDivision = divisions[0]?.name ?? "Unassigned";
  console.warn(
    `[currentUser] No user found for email=${email}, sub=${profile?.sub}. Auto-creating with role="User", division="${fallbackDivision}".`,
  );
  const created = await createMysqlRow<Row>("users", {
    tokenIdentifier: profile?.sub
      ? herculesTokenIdentifier(profile.sub)
      : `pending:${email}`,
    name: profile?.name ?? email,
    email,
    role: "User",
    division: fallbackDivision,
  });
  tableCache.delete("users");
  return withAvatarUrl(normalize(created));
}

function isAdminUser(user: Row | null | undefined) {
  return user?.role === "Admin";
}

async function assertValidPic(picName: unknown) {
  const trimmed = String(picName ?? "").trim();
  if (!trimmed) return;
  const users = await list("users");
  const match = users.some(
    (u) => String(u.name ?? "").trim().toLowerCase() === trimmed.toLowerCase(),
  );
  if (!match) {
    userError("INVALID_PIC", `PIC "${trimmed}" is not a registered member`);
  }
}

async function activePeriod() {
  const periods = await list("periods");
  return (
    periods.find((p) => p.isActive && !p.isArchived) ??
    periods.find((p) => !p.isArchived) ??
    null
  );
}

/**
 * Resolve point weight for a given role, falling back gracefully:
 *   1. weight matching role+periodId
 *   2. period-agnostic weight (periodId NULL) for that role
 *   3. hardcoded default (EVP=2, PD=2, VP=1, Member=1)
 */
async function resolveRoleWeight(role: string, periodId: string | null) {
  const weights = await list("roleWeights");
  const periodMatch = weights.find(
    (w) =>
      String(w.role ?? "").toLowerCase() === role.toLowerCase() &&
      w.periodId === periodId,
  );
  if (periodMatch) return Number(periodMatch.points ?? 1);

  const fallback = weights.find(
    (w) =>
      String(w.role ?? "").toLowerCase() === role.toLowerCase() &&
      (w.periodId == null || w.periodId === ""),
  );
  if (fallback) return Number(fallback.points ?? 1);

  const defaults: Record<string, number> = { evp: 2, pd: 2, vp: 1, member: 1 };
  return defaults[role.toLowerCase()] ?? 1;
}

/**
 * When a task transitions to "complete", credit KPI points to every
 * assignee using their role-weight × periodId weight. Idempotent: removes
 * any existing ledger rows for this task first, then re-creates.
 *
 * Also reverses prior credit if the task moves *away* from complete.
 */
async function syncTaskKpiLedger(
  taskId: string,
  taskRow: Row,
  reason: "complete" | "uncomplete",
) {
  // Always wipe prior ledger entries for this task — keeps state clean
  // when admins flip status back and forth or edit the assignee list.
  const existing = (await list("kpiLedger")).filter(
    (entry) => entry.taskId === taskId,
  );
  for (const entry of existing) {
    await deleteMysqlRow("kpiLedger", entry._id);
  }
  tableCache.delete("kpiLedger");

  if (reason === "uncomplete") return;

  const assignees = (await list("taskAssignees")).filter(
    (a) => a.taskId === taskId,
  );

  // If no explicit assignees, fall back to PIC as the sole assignee
  // with role inferred from the task division (Member is the safe default).
  const fallbackList =
    assignees.length > 0
      ? assignees
      : taskRow.picName
        ? [{ userName: taskRow.picName, role: "Member" }]
        : [];

  for (const a of fallbackList) {
    const role = String(a.role ?? "Member");
    const points = await resolveRoleWeight(role, taskRow.periodId ?? null);
    await createMysqlRow("kpiLedger", {
      userName: a.userName,
      taskId,
      projectId: null,
      periodId: taskRow.periodId ?? null,
      role,
      points,
      sourceType: "task_complete",
      note: `Task "${taskRow.title ?? taskRow.taskCode}"`,
      createdAt: new Date().toISOString(),
    });
  }
  tableCache.delete("kpiLedger");
}

/** Mirror of syncTaskKpiLedger, but for projects. */
async function syncProjectKpiLedger(
  projectId: string,
  projectRow: Row,
  reason: "complete" | "uncomplete",
) {
  const existing = (await list("kpiLedger")).filter(
    (entry) => entry.projectId === projectId,
  );
  for (const entry of existing) {
    await deleteMysqlRow("kpiLedger", entry._id);
  }
  tableCache.delete("kpiLedger");

  if (reason === "uncomplete") return;

  const assignees = (await list("projectAssignees")).filter(
    (a) => a.projectId === projectId,
  );

  const fallbackList =
    assignees.length > 0
      ? assignees
      : projectRow.ownerName
        ? [{ userName: projectRow.ownerName, role: "Member" }]
        : [];

  for (const a of fallbackList) {
    const role = String(a.role ?? "Member");
    const points = await resolveRoleWeight(role, projectRow.periodId ?? null);
    await createMysqlRow("kpiLedger", {
      userName: a.userName,
      taskId: null,
      projectId,
      periodId: projectRow.periodId ?? null,
      role,
      points,
      sourceType: "project_complete",
      note: `Project "${projectRow.name}"`,
      createdAt: new Date().toISOString(),
    });
  }
  tableCache.delete("kpiLedger");
}

/** Resolve projectName → projectId by case-insensitive name match. */
async function resolveProjectId(
  projectName: string | null | undefined,
): Promise<string | null> {
  const trimmed = String(projectName ?? "").trim();
  if (!trimmed) return null;
  const projects = await list("projects");
  const match = projects.find(
    (p) => String(p.name ?? "").trim().toLowerCase() === trimmed.toLowerCase(),
  );
  return match?._id ?? null;
}

function assertCompletionPaperwork(input: Row, existing: Row | null) {
  // Only enforce when the status is being set to "complete" on this update.
  if (input.status !== "complete") return;
  // Skip if the task is already complete and we're just editing other fields
  // without changing status (the requirement targets the *transition*, not
  // every subsequent edit). UI sends status on every save, so we re-check.
  const lpjLink = input.lpjLink ?? existing?.lpjLink;
  const financeLink = input.financeLink ?? existing?.financeLink;
  if (!lpjLink || !String(lpjLink).trim()) {
    userError(
      "MISSING_LPJ_LINK",
      "Link Laporan Pertanggungjawaban (LPJ) wajib diisi sebelum task diselesaikan",
    );
  }
  if (!financeLink || !String(financeLink).trim()) {
    userError(
      "MISSING_FINANCE_LINK",
      "Link Laporan Pemasukan & Pengeluaran wajib diisi sebelum task diselesaikan",
    );
  }
}

function assertProjectCompletionPaperwork(input: Row, existing: Row | null) {
  if (input.status !== "completed") return;
  const lpjLink = input.lpjLink ?? existing?.lpjLink;
  const financeLink = input.financeLink ?? existing?.financeLink;
  if (!lpjLink || !String(lpjLink).trim()) {
    userError(
      "MISSING_LPJ_LINK",
      "Link LPJ project wajib diisi sebelum project diselesaikan",
    );
  }
  if (!financeLink || !String(financeLink).trim()) {
    userError(
      "MISSING_FINANCE_LINK",
      "Link laporan keuangan project wajib diisi sebelum project diselesaikan",
    );
  }
}

function cleanUndefined(values: Row) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
}

function groupCount<T extends Row>(rows: T[], key: keyof T) {
  return rows.reduce<Record<string, number>>((acc, row) => {
    const value = String(row[key] ?? "Unassigned");
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

function breakdown(rows: Row[], key: string) {
  return Object.entries(groupCount(rows, key)).map(([name, value]) => ({
    name,
    value,
  }));
}

function countByStatus<T extends Row>(
  rows: T[],
  statuses: Record<string, number>,
) {
  const result = { ...statuses };
  for (const row of rows) {
    const status = String(row.status ?? "");
    if (status in result) result[status] += 1;
  }
  return result;
}

async function dashboardOverview() {
  const [members, projects, tasks, surveys] = await Promise.all([
    list("users"),
    list("projects"),
    list("tasks"),
    list("surveys"),
  ]);
  const activeProjects = projects.filter((p) => p.status !== "completed");
  const completedTasks = tasks.filter((t) => t.status === "complete");
  const completedProjects = projects.filter((p) => p.status === "completed");
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
  const inProgressProjects = projects.filter((p) => p.status === "in_progress");
  const totalBudget = sum(tasks, "budget");
  const totalRealization = sum(tasks, "budgetRealization");
  const lpjSubmitted = tasks.filter((task) => Boolean(task.lpjSubmitted)).length;
  const today = new Date().toISOString().slice(0, 10);
  const overdueTaskRows = tasks.filter(
    (task) =>
      task.status !== "complete" &&
      task.status !== "cancelled" &&
      task.deadline &&
      String(task.deadline).slice(0, 10) < today,
  );
  const upcomingTaskRows = tasks
    .filter(
      (task) =>
        task.status !== "complete" &&
        task.status !== "cancelled" &&
        task.deadline &&
        String(task.deadline).slice(0, 10) >= today,
    )
    .sort((a, b) => toTime(a.deadline) - toTime(b.deadline))
    .slice(0, 5)
    .map((task) => ({
      _id: task._id,
      title: task.title,
      taskCode: task.taskCode,
      deadline: task.deadline,
      status: task.status,
      priority: task.priority,
      picName: task.picName,
      division: task.division,
    }));
  const upcomingProjectRows = projects
    .filter((project) => project.status !== "completed" && project.status !== "cancelled")
    .sort((a, b) => toTime(a.startDate) - toTime(b.startDate))
    .slice(0, 5)
    .map((project) => ({
      _id: project._id,
      name: project.name,
      ownerName: project.ownerName,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      division: project.division,
    }));
  const divisionWorkload = divisionPerformance(tasks);
  const recentTasks = [...tasks]
    .sort((a, b) => Number(b._creationTime ?? 0) - Number(a._creationTime ?? 0))
    .slice(0, 5)
    .map((task) => ({
      _id: task._id,
      title: task.title,
      taskCode: task.taskCode,
      status: task.status,
      priority: task.priority,
      division: task.division,
      picName: task.picName,
      createdAt: new Date(task._creationTime ?? Date.now()).toISOString(),
    }));

  const totalPoints = sum(tasks, "points") + sum(projects, "points");
  const pointsEarned =
    tasks
      .filter((t) => t.status === "complete")
      .reduce((acc, t) => acc + Number(t.points ?? 1), 0) +
    projects
      .filter((p) => p.status === "completed")
      .reduce((acc, p) => acc + Number(p.points ?? 1), 0);

  return {
    scorecards: {
      totalMembers: members.length,
      totalSurveys: surveys.length,
      totalProjects: projects.length,
      completedProjects: completedProjects.length,
      inProgressProjects: inProgressProjects.length,
      projectCompletionRate: pct(completedProjects.length, projects.length),
      activeProjects: activeProjects.length,
      totalTasks: tasks.length,
      completedTasks: completedTasks.length,
      inProgressTasks: inProgressTasks.length,
      pendingTasks: tasks.filter((t) => t.status === "pending").length,
      taskCompletionRate: pct(completedTasks.length, tasks.length),
      totalBudget,
      totalRealization,
      budgetRealization: totalRealization,
      budgetUtilization: pct(totalRealization, totalBudget),
      lpjSubmitted,
      lpjRate: pct(lpjSubmitted, tasks.length),
      overdueTasks: overdueTaskRows.length,
      totalPoints,
      pointsEarned,
      pointsEarnedRate: pct(pointsEarned, totalPoints),
    },
    taskStatusBreakdown: countByStatus(tasks, emptyTaskStatusBreakdown()),
    projectStatusBreakdown: countByStatus(projects, emptyProjectStatusBreakdown()),
    upcomingTasks: upcomingTaskRows,
    upcomingProjects: upcomingProjectRows,
    divisionWorkload,
    recentTasks,
  };
}

async function financialSummary() {
  const [tasks, projects] = await Promise.all([list("tasks"), list("projects")]);
  const totalBudget = sum(tasks, "budget");
  const totalRealization = sum(tasks, "budgetRealization");
  const lpjSubmittedCount = tasks.filter((task) => Boolean(task.lpjSubmitted)).length;
  const lpjPendingCount = tasks.filter(
    (task) => task.status === "complete" && !task.lpjSubmitted,
  ).length;

  return {
    totalBudget,
    totalRealization,
    totalTasks: tasks.length,
    totalProjects: projects.length,
    lpjSubmittedCount,
    lpjPendingCount,
    remainingBudget: totalBudget - totalRealization,
    utilizationRate: totalBudget ? (totalRealization / totalBudget) * 100 : 0,
    byDivision: aggregateMoney(tasks, "division").sort((a, b) => b.budget - a.budget),
    byProject: aggregateMoney(tasks, "projectName").sort((a, b) => b.budget - a.budget),
    lpjDetails: tasks.map((task) => ({
      _id: task._id,
      taskCode: task.taskCode,
      title: task.title,
      projectName: task.projectName ?? "Unassigned",
      division: task.division,
      picName: task.picName,
      budget: task.budget,
      budgetRealization: task.budgetRealization,
      status: task.status,
      lpjSubmitted: task.lpjSubmitted,
      lpjSubmittedDate: task.lpjSubmittedDate,
    })),
    tasks,
  };
}

async function kpiMetrics(args: { periodId?: string | null } = {}) {
  const [members, allProjects, allTasks, ledger, periods] = await Promise.all([
    list("users"),
    list("projects"),
    list("tasks"),
    list("kpiLedger"),
    list("periods"),
  ]);

  // Resolve period filter — null = "all periods", otherwise scope to one.
  const active = periods.find((p) => p.isActive && !p.isArchived);
  const periodId =
    args.periodId === undefined
      ? active?._id ?? null // default = active period when caller doesn't specify
      : args.periodId;
  const inPeriod = (row: Row) =>
    periodId == null || row.periodId == null || row.periodId === periodId;
  const tasks = allTasks.filter(inPeriod);
  const projects = allProjects.filter(inPeriod);
  const periodLedger = ledger.filter(
    (entry) => periodId == null || entry.periodId === periodId,
  );

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.status === "complete").length;
  const totalProjects = projects.length;
  const completedProjects = projects.filter((project) => project.status === "completed").length;
  const lpjSubmitted = tasks.filter((task) => Boolean(task.lpjSubmitted)).length;
  const totalBudget = sum(tasks, "budget");
  const totalRealization = sum(tasks, "budgetRealization");
  const totalAttendees = sum(tasks, "attendeeCount");
  const priorityCounts = { high: 0, medium: 0, low: 0 };
  const monthlyActivity = Array.from({ length: 12 }, (_, month) => ({
    month,
    tasks: 0,
    completed: 0,
    budget: 0,
    realization: 0,
  }));

  for (const task of tasks) {
    if (task.priority in priorityCounts) {
      priorityCounts[task.priority as keyof typeof priorityCounts] += 1;
    }

    const month = task.deadline ? new Date(task.deadline).getMonth() : -1;
    if (month >= 0 && month < monthlyActivity.length) {
      monthlyActivity[month].tasks += 1;
      if (task.status === "complete") monthlyActivity[month].completed += 1;
      monthlyActivity[month].budget += Number(task.budget ?? 0);
      monthlyActivity[month].realization += Number(task.budgetRealization ?? 0);
    }
  }

  // Total potential = sum of task points * # assignees (or 1 if no assignees yet)
  // plus project points. Points earned comes from the ledger (auto-credited
  // when tasks transitioned to complete).
  const pointsEarned = sum(periodLedger, "points");
  const totalPoints =
    sum(tasks, "points") + sum(projects, "points") || pointsEarned;

  return {
    scorecards: {
      totalTasks,
      completedTasks,
      taskCompletionRate: pct(completedTasks, totalTasks),
      totalProjects,
      completedProjects,
      projectCompletionRate: pct(completedProjects, totalProjects),
      lpjSubmitted,
      lpjRate: pct(lpjSubmitted, totalTasks),
      totalBudget,
      totalRealization,
      budgetUtilization: pct(totalRealization, totalBudget),
      totalAttendees,
      totalMembers: members.length,
      totalPoints,
      pointsEarned,
      pointsEarnedRate: pct(pointsEarned, totalPoints),
    },
    byDivision: divisionPerformance(tasks),
    memberLeaderboard: memberPerformance(tasks, projects, periodLedger),
    priorityCounts,
    monthlyActivity,
    activePeriodId: periodId,
  };
}

async function surveySummary() {
  const [surveys, projects] = await Promise.all([list("surveys"), list("projects")]);
  const averageRating = surveys.length
    ? sum(surveys, "overallRating") / surveys.length
    : 0;
  const projectMap = new Map<string, { count: number; totalRating: number }>();

  for (const survey of surveys) {
    const projectName = String(survey.projectName ?? "Unassigned");
    const entry = projectMap.get(projectName) ?? { count: 0, totalRating: 0 };
    entry.count += 1;
    entry.totalRating += Number(survey.overallRating ?? 0);
    projectMap.set(projectName, entry);
  }

  const projectNames = Array.from(
    new Set([
      ...projects.map((project) => String(project.name ?? "")).filter(Boolean),
      ...surveys.map((survey) => String(survey.projectName ?? "")).filter(Boolean),
    ]),
  ).sort();
  const summaries = projectNames.map((projectName) => {
    const entry = projectMap.get(projectName);
    return {
      projectName,
      responseCount: entry?.count ?? 0,
      avgRating: entry?.count ? entry.totalRating / entry.count : 0,
    };
  });
  const recentSurveys = [...surveys]
    .sort((a, b) => toTime(b.submittedAt) - toTime(a.submittedAt))
    .slice(0, 20);

  return {
    surveys,
    totalResponses: surveys.length,
    averageRating,
    projectNames,
    summaries,
    recentSurveys,
  };
}

function sum(rows: Row[], key: string) {
  return rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);
}

function pct(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

function aggregateMoney(rows: Row[], key: string) {
  return Object.values(
    rows.reduce<Record<string, Row>>((acc, row) => {
      const name = String(row[key] ?? "Unassigned");
      acc[name] ??= { name, budget: 0, realization: 0, taskCount: 0 };
      acc[name].budget += Number(row.budget ?? 0);
      acc[name].realization += Number(row.budgetRealization ?? 0);
      acc[name].taskCount += 1;
      return acc;
    }, {}),
  );
}

function divisionPerformance(tasks: Row[]) {
  const divisions = new Map<
    string,
    {
      tasks: number;
      completed: number;
      budget: number;
      realization: number;
      attendees: number;
      points: number;
      pointsEarned: number;
    }
  >();

  for (const task of tasks) {
    const name = String(task.division ?? "Unassigned");
    const current =
      divisions.get(name) ??
      {
        tasks: 0,
        completed: 0,
        budget: 0,
        realization: 0,
        attendees: 0,
        points: 0,
        pointsEarned: 0,
      };
    current.tasks += 1;
    const taskPoints = Number(task.points ?? 1);
    current.points += taskPoints;
    if (task.status === "complete") {
      current.completed += 1;
      current.pointsEarned += taskPoints;
    }
    current.budget += Number(task.budget ?? 0);
    current.realization += Number(task.budgetRealization ?? 0);
    current.attendees += Number(task.attendeeCount ?? 0);
    divisions.set(name, current);
  }

  return Array.from(divisions.entries())
    .map(([name, data]) => ({
      name,
      total: data.tasks,
      tasks: data.tasks,
      completed: data.completed,
      completionRate: data.tasks ? Math.round((data.completed / data.tasks) * 100) : 0,
      budget: data.budget,
      realization: data.realization,
      attendees: data.attendees,
      points: data.points,
      pointsEarned: data.pointsEarned,
      pointsRate: data.points
        ? Math.round((data.pointsEarned / data.points) * 100)
        : 0,
    }))
    .sort(
      (a, b) =>
        b.pointsEarned - a.pointsEarned ||
        b.pointsRate - a.pointsRate ||
        b.tasks - a.tasks,
    );
}

function memberPerformance(
  tasks: Row[],
  projects: Row[] = [],
  ledger: Row[] = [],
) {
  const members = new Map<
    string,
    {
      name: string;
      tasks: number;
      completed: number;
      lpjDone: number;
      budget: number;
      realization: number;
      attendees: number;
      points: number;
      pointsEarned: number;
    }
  >();

  const blank = (name: string) => ({
    name,
    tasks: 0,
    completed: 0,
    lpjDone: 0,
    budget: 0,
    realization: 0,
    attendees: 0,
    points: 0,
    pointsEarned: 0,
  });

  for (const task of tasks) {
    const name = String(task.picName ?? "Unassigned");
    const current = members.get(name) ?? blank(name);
    current.tasks += 1;
    const taskPoints = Number(task.points ?? 1);
    current.points += taskPoints;
    if (task.status === "complete") {
      current.completed += 1;
    }
    if (task.lpjSubmitted) current.lpjDone += 1;
    current.budget += Number(task.budget ?? 0);
    current.realization += Number(task.budgetRealization ?? 0);
    current.attendees += Number(task.attendeeCount ?? 0);
    members.set(name, current);
  }

  for (const project of projects) {
    const name = String(project.ownerName ?? "").trim();
    if (!name) continue;
    const current = members.get(name) ?? blank(name);
    const projectPoints = Number(project.points ?? 1);
    current.points += projectPoints;
    members.set(name, current);
  }

  // Authoritative pointsEarned comes from kpiLedger so role-based
  // distribution stays accurate (a single completed task can credit
  // multiple members at different weights).
  for (const entry of ledger) {
    const name = String(entry.userName ?? "").trim();
    if (!name) continue;
    const current = members.get(name) ?? blank(name);
    current.pointsEarned += Number(entry.points ?? 0);
    members.set(name, current);
  }

  return Array.from(members.values())
    .map((member) => ({
      ...member,
      completionRate: member.tasks ? Math.round((member.completed / member.tasks) * 100) : 0,
      lpjRate: member.tasks ? Math.round((member.lpjDone / member.tasks) * 100) : 0,
      pointsRate: member.points
        ? Math.round((member.pointsEarned / member.points) * 100)
        : 0,
    }))
    .sort(
      (a, b) =>
        b.pointsEarned - a.pointsEarned ||
        b.pointsRate - a.pointsRate ||
        b.completed - a.completed ||
        b.tasks - a.tasks,
    );
}

function normalizeDateInput(value: unknown) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  return text.includes("T") ? text.slice(0, 10) : text;
}

function normalizeStatus(value: unknown) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

function sanitizeBulkError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  // Strip MySQL-specific noise that could leak schema details to end users.
  // Map common error codes to friendly text.
  if (/duplicate entry/i.test(raw)) return "Duplicate value detected (likely a unique field collision)";
  if (/cannot be null/i.test(raw)) return "Required field missing in one or more rows";
  if (/data truncat|out of range|incorrect.*value/i.test(raw))
    return "Invalid value in one or more rows (check formats and allowed options)";
  if (/foreign key constraint/i.test(raw))
    return "Referenced record not found (check related IDs)";
  if (/^Request failed: \d+/.test(raw)) return raw;
  // Default: scrub anything that looks like a SQL fragment.
  return raw
    .replace(/^.*?:\s*ER_\w+:\s*/i, "")
    .replace(/at line \d+/gi, "")
    .replace(/for key '[^']+'/gi, "")
    .trim();
}

async function bulkImportProjects(rows: Row[], auth?: AuthState) {
  const user = await currentUser(auth);
  if (!isAdminUser(user)) {
    userError("FORBIDDEN", "Only admins can bulk-import projects");
  }
  const statuses = new Set(["planned", "in_progress", "completed", "cancelled"]);
  const errors: string[] = [];
  const validRows: Row[] = [];

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const rowNum = index + 2;
    const status = normalizeStatus(row.status || "planned");
    const startDate = normalizeDateInput(row.startDate);
    const endDate = normalizeDateInput(row.endDate);

    if (!statuses.has(status)) {
      errors.push(`Row ${rowNum}: Invalid status "${row.status}". Use: planned, in_progress, completed, cancelled`);
      continue;
    }
    if (!String(row.name ?? "").trim()) {
      errors.push(`Row ${rowNum}: Missing project name`);
      continue;
    }
    if (!startDate || !endDate) {
      errors.push(`Row ${rowNum}: Missing start or end date`);
      continue;
    }

    validRows.push({
      name: String(row.name).trim(),
      ownerName: String(row.ownerName ?? "").trim(),
      division: String(row.division ?? "Unassigned").trim(),
      startDate,
      endDate,
      status,
    });
  }

  if (validRows.length === 0) {
    return { imported: 0, errors };
  }

  try {
    const result = await bulkCreateMysqlRows("projects", validRows);
    return { imported: result.inserted.length, errors };
  } catch (error) {
    return {
      imported: 0,
      errors: [
        ...errors,
        `Bulk insert failed (transaction rolled back): ${sanitizeBulkError(error)}`,
      ],
    };
  }
}

async function bulkImportTasks(rows: Row[], auth?: AuthState) {
  const user = await currentUser(auth);
  if (!isAdminUser(user)) {
    userError("FORBIDDEN", "Only admins can bulk-import tasks");
  }
  const statuses = new Set(["pending", "in_progress", "complete", "cancelled"]);
  const priorities = new Set(["high", "medium", "low"]);
  const actorName = user?.name ?? auth?.user?.profile?.name ?? "Unknown";
  // Force-fresh users snapshot for PIC validation (not from 30s cache) —
  // an admin running CSV import might've just added members.
  tableCache.delete("users");
  const knownPicNames = new Set(
    (await list("users"))
      .map((u) => String(u.name ?? "").trim().toLowerCase())
      .filter(Boolean),
  );
  const errors: string[] = [];
  const validRows: Row[] = [];
  const titleByIndex: string[] = [];

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const rowNum = index + 2;
    const status = normalizeStatus(row.status || "pending");
    const priority = String(row.priority ?? "medium").trim().toLowerCase();
    const deadline = normalizeDateInput(row.deadline);
    const picName = String(row.picName ?? "").trim();

    if (!statuses.has(status)) {
      errors.push(`Row ${rowNum}: Invalid status "${row.status}". Use: pending, in_progress, complete, cancelled`);
      continue;
    }
    if (!priorities.has(priority)) {
      errors.push(`Row ${rowNum}: Invalid priority "${row.priority}". Use: high, medium, low`);
      continue;
    }
    if (!String(row.taskCode ?? "").trim() || !String(row.title ?? "").trim()) {
      errors.push(`Row ${rowNum}: Missing task code or title`);
      continue;
    }
    if (!deadline) {
      errors.push(`Row ${rowNum}: Missing deadline`);
      continue;
    }
    if (picName && !knownPicNames.has(picName.toLowerCase())) {
      errors.push(`Row ${rowNum}: PIC "${picName}" is not a registered member`);
      continue;
    }

    validRows.push({
      taskCode: String(row.taskCode).trim(),
      title: String(row.title).trim(),
      projectName: row.projectName ? String(row.projectName).trim() : undefined,
      division: String(row.division ?? "Unassigned").trim(),
      status,
      priority,
      deadline,
      picName,
      budget: Number(row.budget ?? 0),
      budgetRealization: Number(row.budgetRealization ?? 0),
      note: row.note ? String(row.note).trim() : undefined,
      attendeeCount: row.attendeeCount === undefined ? undefined : Number(row.attendeeCount),
      lpjSubmitted: Boolean(row.lpjSubmitted),
    });
    titleByIndex.push(String(row.title).trim());
  }

  if (validRows.length === 0) {
    return { imported: 0, errors };
  }

  let insertedIds: string[];
  try {
    const result = await bulkCreateMysqlRows("tasks", validRows);
    insertedIds = result.inserted;
  } catch (error) {
    return {
      imported: 0,
      errors: [
        ...errors,
        `Bulk insert failed (transaction rolled back): ${sanitizeBulkError(error)}`,
      ],
    };
  }

  // Best-effort activity logs (non-fatal if this fails — tasks already imported)
  try {
    await bulkCreateMysqlRows(
      "activityLogs",
      insertedIds.map((taskId, i) => ({
        taskId,
        actorName,
        action: "created",
        detail: `Imported task "${titleByIndex[i]}" via CSV`,
        createdAt: new Date().toISOString(),
      })),
    );
  } catch (error) {
    console.warn("Activity log bulk insert failed (non-fatal):", error);
  }

  return { imported: insertedIds.length, errors };
}

async function queryByName(name: string, args: any, auth?: AuthState) {
  switch (name) {
    case "users:getCurrentUser":
      return currentUser(auth);
    case "members:listAll":
      return (await list("users")).map(withAvatarUrl);
    case "admin:listDivisions": {
      const [divisions, users] = await Promise.all([list("divisions"), list("users")]);
      return divisions.map((division) => ({
        ...division,
        memberCount: users.filter((user) => user.division === division.name).length,
      }));
    }
    case "projects:listAll":
      return list("projects");
    case "tasks:listAll":
      return list("tasks");
    case "dashboard:getOverview":
      return dashboardOverview();
    case "financials:getSummary":
      return financialSummary();
    case "kpi:getMetrics":
      return kpiMetrics({ periodId: args?.periodId });
    case "kpi:getAnnualReport": {
      // Recap per period — used by the Reports → Annual tab.
      const [tasks, projects, ledger, periods] = await Promise.all([
        list("tasks"),
        list("projects"),
        list("kpiLedger"),
        list("periods"),
      ]);
      const sortedPeriods = [...periods].sort(
        (a, b) => Number(b.year ?? 0) - Number(a.year ?? 0),
      );
      return sortedPeriods.map((period) => {
        const periodTasks = tasks.filter((t) => t.periodId === period._id);
        const periodProjects = projects.filter((p) => p.periodId === period._id);
        const periodLedger = ledger.filter((e) => e.periodId === period._id);
        return {
          period,
          totalTasks: periodTasks.length,
          completedTasks: periodTasks.filter((t) => t.status === "complete").length,
          totalProjects: periodProjects.length,
          completedProjects: periodProjects.filter((p) => p.status === "completed").length,
          totalPoints: sum(periodLedger, "points"),
          memberLeaderboard: memberPerformance(periodTasks, periodProjects, periodLedger).slice(0, 25),
        };
      });
    }
    case "periods:listAll":
      return list("periods");
    case "periods:getActive": {
      const all = await list("periods");
      return all.find((p) => p.isActive && !p.isArchived) ?? null;
    }
    case "roleWeights:listAll":
      return list("roleWeights");
    case "taskContacts:listByTask":
      return (await list("taskContacts")).filter((row) => row.taskId === args.taskId);
    case "taskAssignees:listByTask":
      return (await list("taskAssignees")).filter((row) => row.taskId === args.taskId);
    case "projectContacts:listByProject":
      return (await list("projectContacts")).filter((row) => row.projectId === args.projectId);
    case "projectAssignees:listByProject":
      return (await list("projectAssignees")).filter((row) => row.projectId === args.projectId);
    case "tasks:listByProject":
      return (await list("tasks")).filter((row) => row.projectId === args.projectId);
    case "kpiLedger:listByPeriod":
      return (await list("kpiLedger")).filter(
        (row) => args.periodId == null || row.periodId === args.periodId,
      );
    case "roadmap:getTimeline":
      return list("projects");
    case "admin:getStats": {
      const [
        users,
        divisions,
        projects,
        tasks,
        surveys,
        newsletters,
        comments,
        activityLogs,
      ] = await Promise.all([
        list("users"),
        list("divisions"),
        list("projects"),
        list("tasks"),
        list("surveys"),
        list("newsletters"),
        list("comments"),
        list("activityLogs"),
      ]);
      const divisionsWithCounts = divisions.map((division) => ({
        ...division,
        memberCount: users.filter((user) => user.division === division.name).length,
      }));
      const usersWithAvatars = users.map(withAvatarUrl);
      return {
        tableCounts: {
          users: users.length,
          projects: projects.length,
          tasks: tasks.length,
          surveys: surveys.length,
          newsletters: newsletters.length,
          comments: comments.length,
          activityLogs: activityLogs.length,
        },
        roleBreakdown: {
          admin: users.filter((user) => user.role === "Admin").length,
          user: users.filter((user) => user.role !== "Admin").length,
        },
        users: usersWithAvatars,
        divisions: divisionsWithCounts,
        members: usersWithAvatars,
        allUsers: usersWithAvatars,
        allDivisions: divisionsWithCounts,
      };
    }
    case "comments:listByTask":
      return (await list("comments")).filter((row) => row.taskId === args.taskId);
    case "activityLogs:listByTask":
      return (await list("activityLogs")).filter((row) => row.taskId === args.taskId);
    case "surveys:getSummary":
      return surveySummary();
    case "newsletters:listAll":
      return (await list("newsletters")).map(withNewsletterUrls);
    case "newsletters:getById": {
      const row = await getMysqlRowOrNull<Row>("newsletters", args.id);
      if (!row) return null;
      return withNewsletterUrls(normalize(row));
    }
    case "lpjReports:listAll": {
      const [reports, tasks] = await Promise.all([list("lpjReports"), list("tasks")]);
      return reports.map((report) => withLpjTaskDetails(report, tasks));
    }
    case "lpjReports:getById": {
      const [reportRaw, tasks] = await Promise.all([
        getMysqlRowOrNull<Row>("lpjReports", args.id),
        list("tasks"),
      ]);
      if (!reportRaw) return null;
      return withLpjTaskDetails(normalize(reportRaw), tasks);
    }
    case "lpjReports:listEligibleTasks": {
      const [tasks, reports] = await Promise.all([list("tasks"), list("lpjReports")]);
      const usedTaskIds = new Set(reports.map((report) => report.taskId));
      return tasks
        .filter((task) => !usedTaskIds.has(task._id))
        .map((task) => ({
          _id: task._id,
          taskCode: task.taskCode,
          title: task.title,
          division: task.division,
          picName: task.picName,
          projectName: task.projectName ?? "-",
          budget: task.budget,
          budgetRealization: task.budgetRealization,
          attendeeCount: task.attendeeCount ?? 0,
          deadline: task.deadline,
        }));
    }
    case "feedback:listReceived": {
      const user = await currentUser(auth);
      if (!user) return [];
      const users = await list("users");
      const userById = new Map(users.map((u) => [u._id, u]));
      return (await list("anonymousFeedback"))
        .filter((row) => row.toUserId === user._id)
        .map((row) => ({
          ...row,
          senderName: userById.get(row.fromUserId)?.name ?? "Unknown",
          recipientName: userById.get(row.toUserId)?.name ?? "Unknown",
        }));
    }
    case "feedback:listSent": {
      const user = await currentUser(auth);
      if (!user) return [];
      const users = await list("users");
      const userById = new Map(users.map((u) => [u._id, u]));
      return (await list("anonymousFeedback"))
        .filter((row) => row.fromUserId === user._id)
        .map((row) => ({
          ...row,
          senderName: userById.get(row.fromUserId)?.name ?? "Unknown",
          recipientName: userById.get(row.toUserId)?.name ?? "Unknown",
        }));
    }
    default:
      console.warn(`Missing MySQL query mapping for ${name}`);
      return undefined;
  }
}

export async function queryBackend(functionRef: unknown, args: any, auth?: AuthState) {
  const name = getBackendFunctionName(functionRef);
  if (!name) return undefined;
  const cacheKey = `${name}:${JSON.stringify(args ?? {})}:${auth?.user?.profile?.email ?? ""}`;
  const cached = queryCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const inflight = queryInflight.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const promise = queryByName(name, args ?? {}, auth)
    .then((value) => {
      queryCache.set(cacheKey, {
        value,
        expiresAt: Date.now() + queryCacheMs,
      });
      queryInflight.delete(cacheKey);
      return value;
    })
    .catch((error) => {
      queryInflight.delete(cacheKey);
      throw error;
    });

  queryInflight.set(cacheKey, promise);
  return promise;
}

export async function mutateBackend(functionRef: unknown, args: any, auth?: AuthState) {
  const name = getBackendFunctionName(functionRef);
  if (!name) return undefined;
  const input = args ?? {};

  switch (name) {
    case "users:updateCurrentUser": {
      return currentUser(auth);
    }
    case "members:addMember": {
      const user = await currentUser(auth);
      if (!isAdminUser(user)) userError("FORBIDDEN", "Only admins can add members");
      const email = String(input.email ?? "").trim();
      if (!email) userError("INVALID_INPUT", "Email is required");
      const existing = (await list("users")).find(
        (row) => String(row.email ?? "").toLowerCase() === email.toLowerCase(),
      );
      if (existing) userError("DUPLICATE_EMAIL", `A member with email "${email}" already exists`);
      return createMysqlRow("users", {
        name: String(input.name ?? "").trim(),
        email,
        division: input.division,
        role: input.role,
        tokenIdentifier: `pending:${email}`,
      });
    }
    case "members:updateProfile": {
      const user = await currentUser(auth);
      const userId = resolveId(input);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const isOwnProfile = user._id === userId;
      if (!isAdminUser(user) && !isOwnProfile) {
        userError("FORBIDDEN", "Only admins can edit other profiles");
      }
      return updateMysqlRow(
        "users",
        userId,
        cleanUndefined({
          name: input.name,
          avatarStorageId: input.avatarStorageId,
          division: isAdminUser(user) ? input.division : undefined,
          role: isAdminUser(user) ? input.role : undefined,
        }),
      );
    }
    case "members:deleteMember": {
      const user = await currentUser(auth);
      const userId = resolveId(input);
      if (!isAdminUser(user)) userError("FORBIDDEN", "Only admins can delete members");
      if (user?._id === userId) userError("INVALID_OPERATION", "You cannot delete your own account");
      return deleteMysqlRow("users", userId);
    }
    case "projects:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      assertProjectCompletionPaperwork(input, null);
      const period = input.periodId ? null : await activePeriod();
      const payload = {
        ...input,
        periodId: input.periodId ?? period?._id ?? null,
      };
      const created = await createMysqlRow<Row>("projects", payload);
      tableCache.delete("projects");
      if (payload.status === "completed") {
        await syncProjectKpiLedger(
          String(created.id ?? created._id),
          { ...payload, _id: created.id ?? created._id },
          "complete",
        );
      }
      return created;
    }
    case "projects:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const projectId = resolveId(input);
      const existing = await getMysqlRowOrNull<Row>("projects", projectId);
      if (!existing) userError("NOT_FOUND", "Project no longer exists");
      assertProjectCompletionPaperwork(input, existing);
      const updated = await updateMysqlRow<Row>("projects", projectId, input);
      tableCache.delete("projects");
      const wasComplete = existing.status === "completed";
      const isComplete = (input.status ?? existing.status) === "completed";
      if (isComplete) {
        await syncProjectKpiLedger(projectId, normalize(updated), "complete");
      } else if (wasComplete && !isComplete) {
        await syncProjectKpiLedger(projectId, normalize(updated), "uncomplete");
      }
      // If name changed, keep tasks.projectName in sync (legacy string column)
      if (input.name !== undefined && input.name !== existing.name) {
        const tasks = (await list("tasks")).filter(
          (t) => t.projectId === projectId,
        );
        for (const task of tasks) {
          await updateMysqlRow("tasks", task._id, { projectName: input.name });
        }
        tableCache.delete("tasks");
      }
      return updated;
    }
    case "projects:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const projectId = resolveId(input);
      const ledgerEntries = (await list("kpiLedger")).filter(
        (entry) => entry.projectId === projectId,
      );
      for (const entry of ledgerEntries) {
        await deleteMysqlRow("kpiLedger", entry._id);
      }
      tableCache.delete("kpiLedger");
      return deleteMysqlRow("projects", projectId);
    }
    case "projectContacts:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      if (!input.projectId) userError("INVALID_INPUT", "projectId is required");
      if (!String(input.instansi ?? "").trim()) {
        userError("INVALID_INPUT", "Nama instansi wajib diisi");
      }
      return createMysqlRow("projectContacts", input);
    }
    case "projectContacts:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return updateMysqlRow("projectContacts", resolveId(input), input);
    }
    case "projectContacts:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return deleteMysqlRow("projectContacts", resolveId(input));
    }
    case "projectAssignees:replaceAll": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const projectId = String(input.projectId ?? "");
      if (!projectId) userError("INVALID_INPUT", "projectId is required");
      const list_ = Array.isArray(input.assignees) ? input.assignees : [];
      const existing = (await list("projectAssignees")).filter(
        (a) => a.projectId === projectId,
      );
      for (const row of existing) {
        await deleteMysqlRow("projectAssignees", row._id);
      }
      for (const a of list_) {
        if (!a?.userName || !a?.role) continue;
        await createMysqlRow("projectAssignees", {
          projectId,
          userName: String(a.userName).trim(),
          role: String(a.role).trim(),
          createdAt: new Date().toISOString(),
        });
      }
      tableCache.delete("projectAssignees");
      const project = await getMysqlRowOrNull<Row>("projects", projectId);
      if (project && project.status === "completed") {
        await syncProjectKpiLedger(projectId, normalize(project), "complete");
      }
      return { ok: true };
    }
    case "tasks:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      await assertValidPic(input.picName);
      assertCompletionPaperwork(input, null);
      const period = input.periodId ? null : await activePeriod();
      const projectId =
        input.projectId ?? (await resolveProjectId(input.projectName));
      const payload = {
        ...input,
        periodId: input.periodId ?? period?._id ?? null,
        projectId,
      };
      const created = await createMysqlRow<Row>("tasks", payload);
      tableCache.delete("tasks");
      if (payload.status === "complete") {
        await syncTaskKpiLedger(
          String(created.id ?? created._id),
          { ...payload, _id: created.id ?? created._id },
          "complete",
        );
      }
      return created;
    }
    case "tasks:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      if (input.picName !== undefined) await assertValidPic(input.picName);
      const taskId = resolveId(input);
      const existing = await getMysqlRowOrNull<Row>("tasks", taskId);
      if (!existing) userError("NOT_FOUND", "Task no longer exists");
      assertCompletionPaperwork(input, existing);
      // Keep projectId synced with projectName when the latter changes
      if (input.projectName !== undefined && input.projectId === undefined) {
        input.projectId = await resolveProjectId(input.projectName);
      }
      const updated = await updateMysqlRow<Row>("tasks", taskId, input);
      tableCache.delete("tasks");
      const wasComplete = existing.status === "complete";
      const isComplete =
        (input.status ?? existing.status) === "complete";
      if (isComplete) {
        await syncTaskKpiLedger(taskId, normalize(updated), "complete");
      } else if (wasComplete && !isComplete) {
        await syncTaskKpiLedger(taskId, normalize(updated), "uncomplete");
      }
      return updated;
    }
    case "tasks:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const taskId = resolveId(input);
      // Clean up ledger entries — taskAssignees and contacts cascade via FK.
      const ledgerEntries = (await list("kpiLedger")).filter(
        (entry) => entry.taskId === taskId,
      );
      for (const entry of ledgerEntries) {
        await deleteMysqlRow("kpiLedger", entry._id);
      }
      tableCache.delete("kpiLedger");
      return deleteMysqlRow("tasks", taskId);
    }
    case "taskContacts:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      if (!input.taskId) userError("INVALID_INPUT", "taskId is required");
      if (!String(input.instansi ?? "").trim()) {
        userError("INVALID_INPUT", "Nama instansi wajib diisi");
      }
      return createMysqlRow("taskContacts", input);
    }
    case "taskContacts:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return updateMysqlRow("taskContacts", resolveId(input), input);
    }
    case "taskContacts:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return deleteMysqlRow("taskContacts", resolveId(input));
    }
    case "taskAssignees:replaceAll": {
      // Bulk-replace the assignee list for a task. Easier semantics for the
      // form which always sends the full list on save.
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const taskId = String(input.taskId ?? "");
      if (!taskId) userError("INVALID_INPUT", "taskId is required");
      const list_ = Array.isArray(input.assignees) ? input.assignees : [];
      const existing = (await list("taskAssignees")).filter(
        (a) => a.taskId === taskId,
      );
      for (const row of existing) {
        await deleteMysqlRow("taskAssignees", row._id);
      }
      for (const a of list_) {
        if (!a?.userName || !a?.role) continue;
        await createMysqlRow("taskAssignees", {
          taskId,
          userName: String(a.userName).trim(),
          role: String(a.role).trim(),
          createdAt: new Date().toISOString(),
        });
      }
      tableCache.delete("taskAssignees");
      // If the task is currently complete, re-sync the ledger so the new
      // assignee mix is reflected.
      const task = await getMysqlRowOrNull<Row>("tasks", taskId);
      if (task && task.status === "complete") {
        await syncTaskKpiLedger(taskId, normalize(task), "complete");
      }
      return { ok: true };
    }
    case "roleWeights:upsert": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can edit role weights");
      const role = String(input.role ?? "").trim();
      if (!role) userError("INVALID_INPUT", "Role name is required");
      const points = Number(input.points ?? 0);
      const periodId = input.periodId ?? null;
      const existing = (await list("roleWeights")).find(
        (w) =>
          String(w.role ?? "").toLowerCase() === role.toLowerCase() &&
          w.periodId === periodId,
      );
      if (existing) {
        return updateMysqlRow("roleWeights", existing._id, { points });
      }
      return createMysqlRow("roleWeights", { role, points, periodId });
    }
    case "roleWeights:remove": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can remove role weights");
      return deleteMysqlRow("roleWeights", resolveId(input));
    }
    case "periods:create": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can create periods");
      const name = String(input.name ?? "").trim();
      const year = Number(input.year ?? 0);
      if (!name) userError("INVALID_INPUT", "Period name is required");
      if (!year) userError("INVALID_INPUT", "Year is required");
      const existing = (await list("periods")).find((p) => Number(p.year) === year);
      if (existing) userError("CONFLICT", `Period for year ${year} already exists`);
      return createMysqlRow("periods", {
        name,
        year,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        isActive: Boolean(input.isActive),
        isArchived: false,
        note: input.note ?? null,
      });
    }
    case "periods:update": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can edit periods");
      return updateMysqlRow("periods", resolveId(input), input);
    }
    case "periods:activate": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can activate periods");
      const targetId = resolveId(input);
      // Deactivate all other periods so the active flag is exclusive.
      const all = await list("periods");
      for (const p of all) {
        if (p._id !== targetId && p.isActive) {
          await updateMysqlRow("periods", p._id, { isActive: false });
        }
      }
      return updateMysqlRow("periods", targetId, { isActive: true, isArchived: false });
    }
    case "periods:archive": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can archive periods");
      return updateMysqlRow("periods", resolveId(input), {
        isActive: false,
        isArchived: true,
      });
    }
    case "periods:remove": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can delete periods");
      // Refuse if any task/project is still tied to this period.
      const id = resolveId(input);
      const tasksUsing = (await list("tasks")).some((t) => t.periodId === id);
      const projectsUsing = (await list("projects")).some((p) => p.periodId === id);
      if (tasksUsing || projectsUsing) {
        userError(
          "BAD_REQUEST",
          "Period masih dipakai task/project — arsipkan saja, jangan hapus",
        );
      }
      return deleteMysqlRow("periods", id);
    }
    case "comments:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const sub = auth?.user?.profile?.sub;
      return createMysqlRow("comments", {
        ...input,
        authorName: user.name ?? auth?.user?.profile?.name ?? "User",
        authorTokenIdentifier:
          user.tokenIdentifier ??
          (sub ? herculesTokenIdentifier(sub) : "unknown"),
      });
    }
    case "comments:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const id = resolveId(input);
      const target = await getMysqlRowOrNull<Row>("comments", id);
      if (!target) userError("NOT_FOUND", "Comment no longer exists");
      const isOwner = target.authorTokenIdentifier === user.tokenIdentifier;
      if (!isOwner && !isAdminUser(user)) {
        userError("FORBIDDEN", "You can only delete your own comments");
      }
      return deleteMysqlRow("comments", id);
    }
    case "admin:addDivision": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can add divisions");
      const name = String(input.name ?? "").trim();
      if (!name) userError("INVALID_INPUT", "Division name is required");
      const existing = (await list("divisions")).find(
        (row) => String(row.name ?? "").toLowerCase() === name.toLowerCase(),
      );
      if (existing) userError("CONFLICT", `Division "${name}" already exists`);
      return createMysqlRow("divisions", { ...input, name });
    }
    case "admin:removeDivision": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can remove divisions");
      const id = resolveId(input);
      const target = await getMysqlRowOrNull<Row>("divisions", id);
      if (!target) userError("NOT_FOUND", "Division no longer exists");
      // Original invariant: cannot remove a division still assigned to members.
      const inUse = (await list("users")).some(
        (u2) => u2.division === target.name,
      );
      if (inUse) {
        userError(
          "BAD_REQUEST",
          `Cannot delete "${target.name}" — members are still assigned to it`,
        );
      }
      return deleteMysqlRow("divisions", id);
    }
    case "admin:updateUserRole": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can change roles");
      const targetId = resolveId(input);
      // Original invariant: prevent self-demotion (admin removing own admin role).
      if (u?._id === targetId && input.role !== "Admin") {
        userError(
          "BAD_REQUEST",
          "You cannot remove your own admin role",
        );
      }
      return updateMysqlRow("users", targetId, { role: input.role });
    }
    case "admin:updateUserDivision": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can change divisions");
      return updateMysqlRow("users", resolveId(input), { division: input.division });
    }
    case "admin:purgeTable": {
      const u = await currentUser(auth);
      if (!isAdminUser(u)) userError("FORBIDDEN", "Only admins can purge data");
      const allowedTables: DatabaseTable[] = [
        "comments",
        "activityLogs",
        "surveys",
        "newsletters",
      ];
      if (!allowedTables.includes(input.table)) {
        userError("INVALID_INPUT", "This table cannot be purged.");
      }
      const rows = await list(input.table);
      for (const row of rows) {
        await deleteMysqlRow(input.table, row._id);
      }
      return rows.length;
    }
    case "surveys:create": {
      // Open: anyone signed-in can submit a survey response.
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return createMysqlRow("surveys", input);
    }
    case "surveys:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return deleteMysqlRow("surveys", resolveId(input));
    }
    case "newsletters:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return createMysqlRow("newsletters", input);
    }
    case "newsletters:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return updateMysqlRow("newsletters", resolveId(input), input);
    }
    case "newsletters:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return deleteMysqlRow("newsletters", resolveId(input));
    }
    case "lpjReports:create": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      // Original invariant: one LPJ report per task.
      if (input.taskId) {
        const existing = (await list("lpjReports")).find(
          (row) => row.taskId === input.taskId,
        );
        if (existing) {
          userError(
            "CONFLICT",
            "An LPJ report already exists for this task",
          );
        }
      }
      const authorName = user.name ?? auth?.user?.profile?.name ?? null;
      const isSubmitting = input.status === "submitted";
      return createMysqlRow<Row>("lpjReports", {
        ...input,
        submittedBy: input.submittedBy ?? authorName,
        submittedById: user._id,
        submittedAt: isSubmitting
          ? input.submittedAt ?? new Date().toISOString()
          : null,
      }).then((row) => row.id ?? row._id);
    }
    case "lpjReports:update": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const id = resolveId(input);
      const target = await getMysqlRowOrNull<Row>("lpjReports", id);
      if (!target) userError("NOT_FOUND", "LPJ report no longer exists");
      const updates = { ...input };
      // Edit "rejected" auto-reset ke draft biar bisa di-resubmit
      if (target.status === "rejected") {
        updates.status = "draft";
        updates.reviewedBy = null;
        updates.reviewedAt = null;
        updates.reviewNote = null;
      }
      return updateMysqlRow("lpjReports", id, updates);
    }
    case "lpjReports:remove": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const id = resolveId(input);
      const target = await getMysqlRowOrNull<Row>("lpjReports", id);
      if (!target) userError("NOT_FOUND", "LPJ report no longer exists");
      return deleteMysqlRow("lpjReports", id);
    }
    case "lpjReports:submit": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      return updateMysqlRow("lpjReports", resolveId(input), {
        status: "submitted",
        submittedAt: new Date().toISOString(),
        submittedBy: user.name ?? auth?.user?.profile?.name ?? null,
        submittedById: user._id,
      });
    }
    case "lpjReports:review": {
      const user = await currentUser(auth);
      if (!isAdminUser(user)) userError("FORBIDDEN", "Only admins can review LPJ reports");
      const decision = input.decision;
      if (decision !== "approved" && decision !== "rejected") {
        userError("INVALID_INPUT", "Decision must be 'approved' or 'rejected'");
      }
      return updateMysqlRow("lpjReports", resolveId(input), {
        status: decision,
        reviewNote: input.reviewNote ?? null,
        reviewedBy: user?.name ?? auth?.user?.profile?.name ?? null,
        reviewedAt: new Date().toISOString(),
      });
    }
    case "feedback:send": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      if (!input.toUserId) userError("INVALID_INPUT", "Recipient is required");
      if (input.toUserId === user._id) {
        userError("INVALID_OPERATION", "Cannot send feedback to yourself");
      }
      return createMysqlRow("anonymousFeedback", {
        ...input,
        fromUserId: user._id,
      });
    }
    case "feedback:reply": {
      const user = await currentUser(auth);
      if (!user) userError("NOT_AUTHENTICATED", "User not logged in");
      const id = resolveId(input);
      const target = await getMysqlRowOrNull<Row>("anonymousFeedback", id);
      if (!target) userError("NOT_FOUND", "Feedback no longer exists");
      if (target.toUserId !== user._id) {
        userError("FORBIDDEN", "You can only reply to feedback addressed to you");
      }
      return updateMysqlRow("anonymousFeedback", id, {
        reply: input.reply,
        repliedAt: new Date().toISOString(),
      });
    }
    case "dataImport:bulkImportProjects":
      return bulkImportProjects(input.rows ?? [], auth);
    case "dataImport:bulkImportTasks":
      return bulkImportTasks(input.rows ?? [], auth);
    case "members:generateUploadUrl":
    case "newsletters:generateUploadUrl":
    case "lpjReports:generateUploadUrl":
      return mysqlUploadUrl();
    default:
      throw new Error(`Missing MySQL mutation mapping for ${name}`);
  }
}

const noRefreshMutations = new Set([
  "members:generateUploadUrl",
  "newsletters:generateUploadUrl",
  "lpjReports:generateUploadUrl",
]);

export async function runMutation(functionRef: unknown, args: any, auth?: AuthState) {
  const name = getBackendFunctionName(functionRef);
  const result = await mutateBackend(functionRef, args, auth);
  if (!name || !noRefreshMutations.has(name)) {
    refresh();
  }
  return result;
}
