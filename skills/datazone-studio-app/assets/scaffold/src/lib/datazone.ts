/**
 * Minimal Datazone client for studio apps.
 *
 * Vendored on purpose rather than installed from npm: the app is served by Datazone itself, so the
 * client must match the deployment it runs in, and there is no version of it to choose. Edit it if
 * you need an endpoint that is not covered — `apiFetch` is the escape hatch.
 *
 * Requests are same-origin and relative, so the browser sends the Datazone session cookie and the
 * frontend proxy turns it into the Authorization header the API expects. Never point these calls at
 * an absolute URL or a token: the app has neither, by design.
 */

/**
 * The project branch this build was made from, e.g. "main" or "feat2".
 *
 * Baked in at build time: Datazone builds one bundle per branch, so this cannot change under a running
 * app. There is no `process.env` in a browser bundle — Vite inlines `VITE_`-prefixed variables instead.
 *
 * Pass it to anything branch-scoped. Entities that exist per branch (knowledge objects, for instance)
 * resolve to the default branch when the parameter is omitted, so leaving it out does not fail loudly —
 * it quietly reads main's state while the app runs on a feature branch.
 */
export const branch: string = import.meta.env.VITE_DATAZONE_BRANCH || "main";

/** Id of the project this app lives in — most listings need it to filter to their own project. */
export const projectId: string = import.meta.env.VITE_DATAZONE_PROJECT_ID || "";

/** Query string carrying this app's branch, and the filters given. */
export function branchQuery(filters: Record<string, string> = {}): string {
  const query = new URLSearchParams({ branch });
  for (const [field, value] of Object.entries(filters)) {
    query.append("filters", `[${field}][$eq]:${value}`);
  }
  return query.toString();
}

/** Thrown on 401. The session is gone and this code cannot renew it — the cookie is httpOnly. */
export class DatazoneAuthError extends Error {
  constructor() {
    super("Your Datazone session has expired. Reload the page to sign in again.");
    this.name = "DatazoneAuthError";
  }
}

/** Thrown for any other non-2xx response, carrying the status and the API's message. */
export class DatazoneApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "DatazoneApiError";
    this.status = status;
  }
}

/**
 * The API root, derived from the path this app is served at.
 *
 * BASE_URL is `{prefix}/studio/{app_slug}/{branch_slug}/` (the builder passes it as --base), where
 * prefix is wherever Datazone is mounted — nothing on a root deployment, `/app` on others. The API
 * sits at `/api` under that same prefix, so stripping the studio segments off BASE_URL yields it.
 * Hardcoding "/api" would break every prefixed deployment. Under `npm run dev` BASE_URL is "/", so
 * this resolves to "/api" — which the dev server does not serve; use the proxy in
 * vite.config.js (DZ_DEV_PROXY=1) or `npm run dev:mock`.
 */
function getApiRoot(): string {
  const base = import.meta.env.BASE_URL || "/";
  const served = base.match(/^(.*)\/studio\/[^/]+\/[^/]+\/?$/);
  return `${served ? served[1] : ""}/api`;
}

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.detail === "string") {
      return body.detail;
    }
    if (body && typeof body.message === "string") {
      return body.message;
    }
    return JSON.stringify(body);
  } catch {
    return response.statusText || `Request failed with status ${response.status}`;
  }
}

/**
 * Call any Datazone API path, e.g. `apiFetch("/dataset/list?page_size=10")`.
 *
 * `path` is relative to the API root — do not include `/api`.
 */
export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${getApiRoot()}${path}`, {
    ...init,
    // Same-origin is the default, but be explicit: this is the whole authentication mechanism.
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (response.status === 401) {
    throw new DatazoneAuthError();
  }
  if (!response.ok) {
    throw new DatazoneApiError(response.status, await readError(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export interface DatazoneUser {
  id: string;
  email: string;
  name?: string;
  surname?: string;
  [key: string]: unknown;
}

/** The signed-in user. Use it to greet them, or to branch on who is looking at the app. */
export function getMe(): Promise<DatazoneUser> {
  return apiFetch<DatazoneUser>("/user/me");
}

export interface QueryColumn {
  name: string;
  type: string;
}

/** What POST /dataset/query returns: the rows under `result`, plus the execution's metadata. */
export interface QueryExecution<T = Record<string, unknown>> {
  result: T[] | null;
  data_schema: QueryColumn[] | null;
  duration_ms: number | null;
  row_count: number | null;
  /** Always unset on this endpoint — a failed query is raised as DatazoneApiError instead. */
  error?: string | null;
}

/**
 * Run a SQL query against the datasets the signed-in user can read, returning one object per row.
 *
 * The endpoint wraps the rows in an execution envelope; this unwraps it, because rows are what a
 * component wants. Use executeQueryWithMetadata when you need the schema, the row count or the
 * duration as well.
 *
 * Permissions are enforced by the API, not here: a query touching a dataset the user cannot read
 * fails with DatazoneApiError. Never build the SQL from unvalidated user input.
 */
export async function executeQuery<T = Record<string, unknown>>(
  sql: string,
  tableVersions?: Record<string, number>,
): Promise<T[]> {
  const execution = await executeQueryWithMetadata<T>(sql, tableVersions);
  return execution.result ?? [];
}

/** As executeQuery, but returns the whole execution: rows, column schema, row count, duration. */
export function executeQueryWithMetadata<T = Record<string, unknown>>(
  sql: string,
  tableVersions?: Record<string, number>,
): Promise<QueryExecution<T>> {
  return apiFetch<QueryExecution<T>>("/dataset/query", {
    method: "POST",
    body: JSON.stringify({ query: sql, table_versions: tableVersions }),
  });
}

export interface EndpointResponse<T = Record<string, unknown>> {
  records: T[];
  [key: string]: unknown;
}

/**
 * Call a published Datazone endpoint by its slug.
 *
 * Params become query parameters — endpoint template parameters, plus paging and filters as the
 * endpoint's own documentation describes. The endpoint route keeps only the last of repeated
 * values, so send a list as one comma-separated string.
 */
export function callEndpoint<T = Record<string, unknown>>(
  slug: string,
  params: Record<string, string | number | boolean | Array<string | number> | undefined> = {},
): Promise<EndpointResponse<T>> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        query.append(key, String(item));
      }
    } else {
      query.append(key, String(value));
    }
  }
  const search = query.toString();
  const suffix = search ? `?${search}` : "";
  return apiFetch<EndpointResponse<T>>(`/endpoint/${encodeURIComponent(slug)}${suffix}`);
}
