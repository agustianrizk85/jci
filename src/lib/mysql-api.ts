export type DatabaseTable =
  | "users"
  | "projects"
  | "tasks"
  | "comments"
  | "activityLogs"
  | "divisions"
  | "surveys"
  | "newsletters"
  | "anonymousFeedback"
  | "lpjReports"
  | "periods"
  | "roleWeights"
  | "taskContacts"
  | "taskAssignees"
  | "projectContacts"
  | "projectAssignees"
  | "kpiLedger";

type ApiOptions = {
  signal?: AbortSignal;
};

function apiBaseUrl() {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (typeof raw === "string" && raw.trim()) {
    return raw.replace(/\/$/, "");
  }
  // Fallback to relative "/api" so Vite dev proxy (vite.config.ts) routes
  // to the local Node API. Production builds MUST set VITE_API_BASE_URL.
  return "/api";
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  options: ApiOptions = {},
) {
  const baseUrl = apiBaseUrl();
  const headers = new Headers(init.headers);
  // Accept is a CORS-safelisted header — does NOT trigger preflight.
  // Setting Content-Type on GET would trigger preflight which fails on
  // some hosting (OpenResty/ModSecurity), so only set it when needed.
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    signal: options.signal,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.message ?? `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function checkMysqlHealth(options?: ApiOptions) {
  return request<{ ok: boolean; database: "mysql" }>("/health", {}, options);
}

export function listMysqlRows<T>(table: DatabaseTable, options?: ApiOptions) {
  return request<T[]>(`/db/${table}`, {}, options);
}

export async function getMysqlRow<T>(
  table: DatabaseTable,
  id: string,
  options?: ApiOptions,
) {
  return request<T>(`/db/${table}/${id}`, {}, options);
}

export async function getMysqlRowOrNull<T>(
  table: DatabaseTable,
  id: string,
  options?: ApiOptions,
): Promise<T | null> {
  try {
    return await request<T>(`/db/${table}/${id}`, {}, options);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/Record not found/i.test(message)) return null;
    throw error;
  }
}

export function createMysqlRow<T>(
  table: DatabaseTable,
  values: Record<string, unknown>,
) {
  return request<T>(`/db/${table}`, {
    method: "POST",
    body: JSON.stringify(values),
  });
}

export function bulkCreateMysqlRows(
  table: DatabaseTable,
  rows: Record<string, unknown>[],
) {
  return request<{ inserted: string[] }>(`/db/${table}/bulk`, {
    method: "POST",
    body: JSON.stringify({ rows }),
  });
}

export function updateMysqlRow<T>(
  table: DatabaseTable,
  id: string,
  values: Record<string, unknown>,
) {
  return request<T>(`/db/${table}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  });
}

export function deleteMysqlRow(table: DatabaseTable, id: string) {
  return request<void>(`/db/${table}/${id}`, {
    method: "DELETE",
  });
}

export function mysqlUploadUrl() {
  return `${apiBaseUrl()}/upload`;
}

export function mysqlStorageUrl(storageId?: string | null) {
  if (!storageId) return null;
  if (/^https?:\/\//i.test(storageId)) return storageId;
  return `${apiBaseUrl()}/uploads/${encodeURIComponent(storageId)}`;
}
