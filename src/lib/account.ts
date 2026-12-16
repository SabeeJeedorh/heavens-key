/**
 * Account/session facade for the JIDO UI, backed by the HavenKey Laravel API
 * (POST /auth/register, POST /auth/login, GET /auth/me, POST /auth/logout).
 *
 * Session = the signed-in user cached from the API plus the Sanctum token held
 * in `tokenStore`. Passwords never touch browser storage.
 */
import { api, ApiError, tokenStore, type FieldErrors } from "./api/client";
import type { ApiUser, AuthResponse } from "./api/types";

export type Session = {
  name: string;
  email: string;
};

export type AuthResult =
  | { ok: true; session: Session }
  | { ok: false; message: string; errors: FieldErrors };

const DEVICE_NAME = "jido-web";

function toSession(user: ApiUser): Session {
  return { name: user.name, email: user.email };
}

function persist(response: AuthResponse, remember: boolean): Session {
  tokenStore.set(response.token, remember);
  tokenStore.setUserRaw(JSON.stringify(response.user), remember);
  return toSession(response.user);
}

function failure(error: unknown): AuthResult {
  if (error instanceof ApiError) {
    const first = Object.values(error.errors)[0]?.[0];
    return { ok: false, message: first ?? error.message, errors: error.errors };
  }
  return { ok: false, message: "Something went wrong. Please try again.", errors: {} };
}

export async function createAccount(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirmation: string;
}): Promise<AuthResult> {
  try {
    const response = await api<AuthResponse>("/auth/register", {
      method: "POST",
      auth: false,
      body: {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim() || undefined,
        password: input.password,
        password_confirmation: input.passwordConfirmation,
        device_name: DEVICE_NAME,
      },
    });
    return { ok: true, session: persist(response, true) };
  } catch (error) {
    return failure(error);
  }
}

export async function signIn(email: string, password: string, remember = true): Promise<AuthResult> {
  try {
    const response = await api<AuthResponse>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email: email.trim().toLowerCase(), password, device_name: DEVICE_NAME },
    });
    return { ok: true, session: persist(response, remember) };
  } catch (error) {
    return failure(error);
  }
}

/** Synchronous read of the cached session (for first paint). */
export function readSession(): Session | null {
  if (typeof window === "undefined" || !tokenStore.get()) return null;
  try {
    const raw = tokenStore.getUserRaw();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ApiUser>;
    if (typeof parsed.email !== "string" || typeof parsed.name !== "string") return null;
    return { name: parsed.name, email: parsed.email };
  } catch {
    return null;
  }
}

/** Confirms the token with the server (GET /auth/me) and refreshes the cache. */
export async function refreshSession(): Promise<Session | null> {
  if (!tokenStore.get()) return null;
  try {
    const { user } = await api<{ user: ApiUser }>("/auth/me");
    tokenStore.setUserRaw(JSON.stringify(user), localStorage.getItem("jido-api-token") !== null);
    return toSession(user);
  } catch (error) {
    // A 401 already cleared storage inside the client. Any other failure
    // (network, 5xx, 403 handled below) must not log the user out spuriously.
    if (error instanceof ApiError && (error.isUnauthenticated || error.status === 403)) {
      tokenStore.clear();
      return null;
    }
    return readSession();
  }
}

/** Revokes the token server-side (best effort) and clears local state. */
export function clearSession() {
  const hadToken = Boolean(tokenStore.get());
  const request = hadToken ? api("/auth/logout", { method: "POST" }).catch(() => undefined) : null;
  tokenStore.clear();
  return request ?? Promise.resolve();
}

/** The Laravel web app origin (hosts the password-reset and client portal pages). */
export function backendOrigin() {
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
  return base.replace(/\/api\/v\d+\/?$/, "").replace(/\/+$/, "");
}

/** Client dashboard on the Laravel app (e.g. https://homenest.mdcoresims.com/client). */
export function clientPortalUrl(): string {
  const configured = process.env.NEXT_PUBLIC_CLIENT_PORTAL_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return `${backendOrigin()}/client`;
}

/** Opens the HavenKey client dashboard in the same tab. */
export function openClientPortal() {
  window.location.assign(clientPortalUrl());
}
