import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

/** List all LPJ reports with task details */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const reports = await ctx.db.query("lpjReports").order("desc").collect();

    return await Promise.all(
      reports.map(async (report) => {
        const task = await ctx.db.get(report.taskId);
        return {
          ...report,
          taskCode: task?.taskCode ?? "—",
          taskTitle: task?.title ?? "Unknown Task",
          division: task?.division ?? "—",
          picName: task?.picName ?? "—",
          projectName: task?.projectName ?? "—",
        };
      }),
    );
  },
});

/** Get a single LPJ report with full details and image URLs */
export const getById = query({
  args: { id: v.id("lpjReports") },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) return null;

    const task = await ctx.db.get(report.taskId);

    // Resolve supporting image URLs
    const supportingImages = await Promise.all(
      (report.supportingImageIds ?? []).map(async (id) => {
        const url = await ctx.storage.getUrl(id);
        return { storageId: id, url };
      }),
    );

    return {
      ...report,
      taskCode: task?.taskCode ?? "—",
      taskTitle: task?.title ?? "Unknown Task",
      division: task?.division ?? "—",
      picName: task?.picName ?? "—",
      projectName: task?.projectName ?? "—",
      supportingImages,
    };
  },
});

/** List tasks that can have LPJ reports created (completed tasks without existing LPJ) */
export const listEligibleTasks = query({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").collect();
    const existingReports = await ctx.db.query("lpjReports").collect();
    const taskIdsWithReports = new Set(existingReports.map((r) => r.taskId));

    return tasks
      .filter((t) => !taskIdsWithReports.has(t._id))
      .map((t) => ({
        _id: t._id,
        taskCode: t.taskCode,
        title: t.title,
        division: t.division,
        picName: t.picName,
        projectName: t.projectName ?? "—",
        budget: t.budget,
        budgetRealization: t.budgetRealization,
        attendeeCount: t.attendeeCount ?? 0,
        deadline: t.deadline,
      }));
  },
});

/** Generate an upload URL for supporting images */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/** Create a new LPJ report */
export const create = mutation({
  args: {
    taskId: v.id("tasks"),
    eventDate: v.string(),
    eventLocation: v.optional(v.string()),
    description: v.string(),
    budgetPlan: v.number(),
    budgetActual: v.number(),
    attendeeCount: v.number(),
    supportingImageIds: v.optional(v.array(v.id("_storage"))),
    status: v.union(v.literal("draft"), v.literal("submitted")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    const actorName = user?.name ?? identity.name ?? "Unknown";

    // Ensure task exists
    const task = await ctx.db.get(args.taskId);
    if (!task) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Task not found" });
    }

    // Check no existing LPJ for this task
    const existing = await ctx.db
      .query("lpjReports")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .first();
    if (existing) {
      throw new ConvexError({ code: "CONFLICT", message: "An LPJ report already exists for this task" });
    }

    const now = new Date().toISOString();
    const isSubmitting = args.status === "submitted";

    const reportId = await ctx.db.insert("lpjReports", {
      ...args,
      submittedBy: isSubmitting ? actorName : undefined,
      submittedAt: isSubmitting ? now : undefined,
    });

    // If submitting, also update the task's LPJ flag
    if (isSubmitting) {
      await ctx.db.patch(args.taskId, {
        lpjSubmitted: true,
        lpjSubmittedDate: now,
      });
    }

    return reportId;
  },
});

/** Update a draft LPJ report */
export const update = mutation({
  args: {
    id: v.id("lpjReports"),
    eventDate: v.optional(v.string()),
    eventLocation: v.optional(v.string()),
    description: v.optional(v.string()),
    budgetPlan: v.optional(v.number()),
    budgetActual: v.optional(v.number()),
    attendeeCount: v.optional(v.number()),
    supportingImageIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const report = await ctx.db.get(args.id);
    if (!report) {
      throw new ConvexError({ code: "NOT_FOUND", message: "LPJ report not found" });
    }
    if (report.status !== "draft" && report.status !== "rejected") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Only draft or rejected reports can be edited" });
    }

    const { id, ...updates } = args;
    const filteredUpdates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) filteredUpdates[key] = value;
    }

    // If rejected, reset to draft on edit
    if (report.status === "rejected") {
      filteredUpdates.status = "draft";
      filteredUpdates.reviewedBy = undefined;
      filteredUpdates.reviewedAt = undefined;
      filteredUpdates.reviewNote = undefined;
    }

    await ctx.db.patch(id, filteredUpdates);
  },
});

/** Submit a draft LPJ report for review */
export const submit = mutation({
  args: { id: v.id("lpjReports") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    const actorName = user?.name ?? identity.name ?? "Unknown";

    const report = await ctx.db.get(args.id);
    if (!report) {
      throw new ConvexError({ code: "NOT_FOUND", message: "LPJ report not found" });
    }
    if (report.status !== "draft" && report.status !== "rejected") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Only draft or rejected reports can be submitted" });
    }

    const now = new Date().toISOString();
    await ctx.db.patch(args.id, {
      status: "submitted",
      submittedBy: actorName,
      submittedAt: now,
    });

    // Update task LPJ flag
    await ctx.db.patch(report.taskId, {
      lpjSubmitted: true,
      lpjSubmittedDate: now,
    });
  },
});

/** Approve or reject an LPJ report (admin only) */
export const review = mutation({
  args: {
    id: v.id("lpjReports"),
    decision: v.union(v.literal("approved"), v.literal("rejected")),
    reviewNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user || user.role !== "Admin") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Only admins can review LPJ reports" });
    }

    const report = await ctx.db.get(args.id);
    if (!report) {
      throw new ConvexError({ code: "NOT_FOUND", message: "LPJ report not found" });
    }
    if (report.status !== "submitted") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Only submitted reports can be reviewed" });
    }

    const now = new Date().toISOString();
    await ctx.db.patch(args.id, {
      status: args.decision,
      reviewedBy: user.name ?? "Admin",
      reviewedAt: now,
      reviewNote: args.reviewNote,
    });

    // If rejected, revert task LPJ flag
    if (args.decision === "rejected") {
      await ctx.db.patch(report.taskId, {
        lpjSubmitted: false,
        lpjSubmittedDate: undefined,
      });
    }
  },
});

/** Delete a draft LPJ report */
export const remove = mutation({
  args: { id: v.id("lpjReports") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const report = await ctx.db.get(args.id);
    if (!report) {
      throw new ConvexError({ code: "NOT_FOUND", message: "LPJ report not found" });
    }
    if (report.status !== "draft") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Only draft reports can be deleted" });
    }

    // Clean up supporting images
    for (const imgId of report.supportingImageIds ?? []) {
      await ctx.storage.delete(imgId);
    }

    await ctx.db.delete(args.id);
  },
});
