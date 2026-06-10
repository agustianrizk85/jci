import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth.ts";
import {
  getBackendFunctionName,
  queryBackend,
  runMutation,
  subscribeBackendRefresh,
} from "@/lib/mysql-backend.ts";

export function useQuery<T = any>(functionRef: unknown, args?: unknown): T | undefined {
  const auth = useAuth();
  const [value, setValue] = useState<any>(undefined);
  const key = useMemo(() => JSON.stringify(args ?? {}), [args]);
  const backendName = getBackendFunctionName(functionRef);

  useEffect(() => {
    if (args === "skip") {
      setValue(undefined);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const result = await queryBackend(backendName, args, auth);
        if (!active) return;
        // Structural equality: keep previous reference when data unchanged
        // so consumers' effects/memos don't fire spuriously on every refresh().
        setValue((prev: any) => {
          try {
            if (JSON.stringify(prev) === JSON.stringify(result)) return prev;
          } catch {
            // Fall through to replacement if value isn't JSON-serializable.
          }
          return result;
        });
      } catch (error) {
        console.error("MySQL query error", error);
        if (active) setValue(undefined);
      }
    };

    void load();
    const unsubscribe = subscribeBackendRefresh(() => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [backendName, key, auth.isAuthenticated, auth.user?.profile?.email]);

  return value as T | undefined;
}

export function useMutation<T = any>(functionRef: unknown): (args?: any) => Promise<T> {
  const auth = useAuth();
  const backendName = getBackendFunctionName(functionRef);
  return useCallback(
    (args?: any) => runMutation(backendName, args, auth) as Promise<T>,
    [backendName, auth.isAuthenticated, auth.user?.profile?.email],
  );
}

export function useConvexAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  return {
    isAuthenticated,
    isLoading,
  };
}

export function Authenticated({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading || !isAuthenticated) return null;
  return <>{children}</>;
}

export function Unauthenticated({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading || isAuthenticated) return null;
  return <>{children}</>;
}

export function AuthLoading({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  if (!isLoading) return null;
  return <>{children}</>;
}
