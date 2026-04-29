import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    role: v.union(v.literal("Admin"), v.literal("User")),
    division: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"])
    .index("by_division", ["division"])
    .index("by_role", ["role"]),

  projects: defineTable({
    name: v.string(),
    ownerName: v.string(),
    division: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(
      v.literal("planned"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
  })
    .index("by_division", ["division"])
    .index("by_status", ["status"])
    .index("by_owner_name", ["ownerName"]),

  tasks: defineTable({
    taskCode: v.string(),
    title: v.string(),
    projectName: v.optional(v.string()),
    division: v.string(),
    status: v.union(
      v.literal("complete"),
      v.literal("in_progress"),
      v.literal("pending"),
      v.literal("cancelled"),
    ),
    priority: v.union(
      v.literal("high"),
      v.literal("medium"),
      v.literal("low"),
    ),
    deadline: v.string(),
    picName: v.string(),
    budget: v.number(),
    budgetRealization: v.number(),
    note: v.optional(v.string()),
    attendeeCount: v.optional(v.number()),
    lpjSubmitted: v.boolean(),
    lpjSubmittedDate: v.optional(v.string()),
  })
    .index("by_task_code", ["taskCode"])
    .index("by_pic_name", ["picName"])
    .index("by_status", ["status"])
    .index("by_division", ["division"])
    .index("by_priority", ["priority"]),

  comments: defineTable({
    taskId: v.id("tasks"),
    authorName: v.string(),
    authorTokenIdentifier: v.string(),
    body: v.string(),
    createdAt: v.string(),
  })
    .index("by_task", ["taskId"]),

  activityLogs: defineTable({
    taskId: v.id("tasks"),
    actorName: v.string(),
    action: v.string(),
    detail: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_task", ["taskId"]),

  divisions: defineTable({
    name: v.string(),
  }).index("by_name", ["name"]),

  surveys: defineTable({
    projectName: v.string(),
    respondentName: v.string(),
    overallRating: v.number(),
    feedback: v.optional(v.string()),
    submittedAt: v.string(),
  }).index("by_project_name", ["projectName"]),

  newsletters: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    coverImageId: v.optional(v.id("_storage")),
    pageImageIds: v.optional(v.array(v.id("_storage"))),
    content: v.optional(v.string()),
    generatedAt: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("published"),
      v.literal("sent"),
    ),
  }),

  anonymousFeedback: defineTable({
    fromUserId: v.id("users"),
    toUserId: v.id("users"),
    message: v.string(),
    reply: v.optional(v.string()),
    repliedAt: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_to_user", ["toUserId"])
    .index("by_from_user", ["fromUserId"]),

  lpjReports: defineTable({
    taskId: v.id("tasks"),
    eventDate: v.string(),
    eventLocation: v.optional(v.string()),
    description: v.string(),
    budgetPlan: v.number(),
    budgetActual: v.number(),
    attendeeCount: v.number(),
    supportingImageIds: v.optional(v.array(v.id("_storage"))),
    status: v.union(
      v.literal("draft"),
      v.literal("submitted"),
      v.literal("approved"),
      v.literal("rejected"),
    ),
    submittedBy: v.optional(v.string()),
    submittedAt: v.optional(v.string()),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.string()),
    reviewNote: v.optional(v.string()),
  })
    .index("by_task", ["taskId"])
    .index("by_status", ["status"]),
});
