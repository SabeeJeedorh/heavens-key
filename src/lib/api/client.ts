/**
 * HavenKey API v1 client.
 *
 * Mirrors the contract in backend/routes/api.php: JSON over HTTPS, Sanctum
 * bearer tokens (no cookies / CSRF), Laravel validation errors (422).
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

/** Laravel app origin (API base minus /api/vN). */
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+$/, "");

/** The API returns storage paths like `/storage/...`; make them absolute. */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return /^https?:\/\//i.test(path) ? path : `${BACKEND_ORIGIN}/${path.replace(/^\/+/, "")}`;
}

const TOKEN_KEY = "jido-api-token";
const USER_KEY = "jido-api-user";

/* ------------------------------ token storage ------------------------------ */

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  },
  set(token: string, remember = true) {
    const keep = remember ? localStorage : sessionStorage;
    const drop = remember ? sessionStorage : localStorage;
    keep.setItem(TOKEN_KEY, token);
    drop.removeItem(TOKEN_KEY);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
  getUserRaw(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
  },
  setUserRaw(value: string, remember = true) {
    (remember ? localStorage : sessionStorage).setItem(USER_KEY, value);
  },
};

/* --------------------------------- errors ---------------------------------- */

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** First validation message for a field, if any. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }

  get isValidation() {
    return this.status === 422;
  }
  get isUnauthenticated() {
    return this.status === 401;
  }
  get isNetwork() {
    return this.status === 0;
  }
}

/* --------------------------------- request --------------------------------- */

type Query = Record<string, string | number | boolean | string[] | null | undefined>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  auth?: boolean; // attach bearer token (default true when one exists)
  signal?: AbortSignal;
};

export function buildQuery(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(`${key}[]`, item));
    } else {
      params.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Listeners notified when the server rejects our token (expired/revoked). */
const unauthorizedListeners = new Set<() => void>();
export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = auth ? tokenStore.get() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  const data: unknown = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const payload = (data ?? {}) as { message?: string; errors?: FieldErrors };
    if (response.status === 401 && token) {
      tokenStore.clear();
      unauthorizedListeners.forEach((listener) => listener());
    }
    const fallback =
      response.status === 429
        ? "Too many attempts. Please wait a moment and try again."
        : "Something went wrong. Please try again.";
    throw new ApiError(payload.message ?? fallback, response.status, payload.errors);
  }

  return data as T;
}
