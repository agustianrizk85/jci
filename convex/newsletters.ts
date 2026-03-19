import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const newsletters = await ctx.db.query("newsletters").order("desc").collect();

    // Resolve cover image URLs
    return await Promise.all(
      newsletters.map(async (nl) => {
        const coverUrl = nl.coverImageId
          ? await ctx.storage.getUrl(nl.coverImageId)
          : null;
        return { ...nl, coverUrl };
      }),
    );
  },
});

export const getById = query({
  args: { id: v.id("newsletters") },
  handler: async (ctx, args) => {
    const nl = await ctx.db.get(args.id);
    if (!nl) return null;

    // Resolve all page image URLs
    const pageUrls = await Promise.all(
      (nl.pageImageIds ?? []).map(async (id) => {
        const url = await ctx.storage.getUrl(id);
        return { storageId: id, url };
      }),
    );

    const coverUrl = nl.coverImageId
      ? await ctx.storage.getUrl(nl.coverImageId)
      : null;

    return { ...nl, coverUrl, pageUrls };
  },
});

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

export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    coverImageId: v.optional(v.id("_storage")),
    pageImageIds: v.array(v.id("_storage")),
    status: v.union(v.literal("draft"), v.literal("published")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    return await ctx.db.insert("newsletters", {
      ...args,
      generatedAt: new Date().toISOString(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("newsletters"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    coverImageId: v.optional(v.id("_storage")),
    pageImageIds: v.optional(v.array(v.id("_storage"))),
    status: v.optional(v.union(v.literal("draft"), v.literal("published"))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    const { id, ...updates } = args;
    const filteredUpdates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) filteredUpdates[key] = value;
    }
    await ctx.db.patch(id, filteredUpdates);
  },
});

export const remove = mutation({
  args: { id: v.id("newsletters") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }
    const nl = await ctx.db.get(args.id);
    if (!nl) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Newsletter not found" });
    }

    // Clean up storage files
    for (const pageId of nl.pageImageIds ?? []) {
      await ctx.storage.delete(pageId);
    }
    if (nl.coverImageId) {
      await ctx.storage.delete(nl.coverImageId);
    }

    await ctx.db.delete(args.id);
  },
});
