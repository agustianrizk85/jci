/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activityLogs from "../activityLogs.js";
import type * as admin from "../admin.js";
import type * as comments from "../comments.js";
import type * as dashboard from "../dashboard.js";
import type * as dataImport from "../dataImport.js";
import type * as feedback from "../feedback.js";
import type * as financials from "../financials.js";
import type * as kpi from "../kpi.js";
import type * as lpjReports from "../lpjReports.js";
import type * as members from "../members.js";
import type * as newsletters from "../newsletters.js";
import type * as projects from "../projects.js";
import type * as roadmap from "../roadmap.js";
import type * as surveys from "../surveys.js";
import type * as tasks from "../tasks.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activityLogs: typeof activityLogs;
  admin: typeof admin;
  comments: typeof comments;
  dashboard: typeof dashboard;
  dataImport: typeof dataImport;
  feedback: typeof feedback;
  financials: typeof financials;
  kpi: typeof kpi;
  lpjReports: typeof lpjReports;
  members: typeof members;
  newsletters: typeof newsletters;
  projects: typeof projects;
  roadmap: typeof roadmap;
  surveys: typeof surveys;
  tasks: typeof tasks;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
