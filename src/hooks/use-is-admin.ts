import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

/**
 * Returns whether the signed-in user has the Admin role.
 * Only used for admin-only operations (member add/delete, role/division
 * changes, LPJ review, division CRUD, table purge). Business-process
 * operations (project/task/newsletter CRUD) are open to any signed-in
 * user — do NOT gate those on this hook.
 *
 * Returns `false` while loading — callers should treat the loading state
 * as "not admin yet" to fail closed.
 */
export function useIsAdmin(): boolean {
  const currentUser = useQuery(api.users.getCurrentUser, {});
  return currentUser?.role === "Admin";
}
