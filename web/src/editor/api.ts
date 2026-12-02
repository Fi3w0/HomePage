import type { ProviderInfo } from "../../../shared/api.ts";
import type { Request } from "./ops.ts";

// Calls to the edit API. The server answers errors as { error: "<code>" }.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(MESSAGES[code] ?? `${code} (${status})`);
  }
}

export const MESSAGES: Record<string, string> = {
  login_required: "signed out: sign in again",
  bad_origin: "request refused (origin)",
  too_large: "too large to save",
  last_board: "the last board can't be removed",
  id_taken: "it already exists",
  not_found: "it no longer exists",
  wrong_password: "wrong password",
  too_many_attempts: "too many attempts: wait 15 minutes",
  no_admin_password: "password sign-in is off on this server",
  discord_denied: "Discord sign-in was cancelled",
  bad_state: "that sign-in link expired or was tampered with: try again",
  discord_failed: "Discord didn't answer properly: try again",
  not_allowed: "this Discord account isn't an admin here",
};

export async function call<T = unknown>(
  req: Request | { method: "GET"; url: string; body?: undefined },
): Promise<T> {
  const res = await fetch(req.url, {
    method: req.method,
    credentials: "same-origin",
    headers: req.body === undefined ? {} : { "Content-Type": "application/json" },
    body: req.body === undefined ? undefined : JSON.stringify(req.body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? "failed");
  return data as T;
}

export const login = (password: string) =>
  call({ method: "POST", url: "/api/auth/login", body: { password } });
export const logout = () => call({ method: "POST", url: "/api/auth/logout" });
export const loadCatalog = () => call<{ providers: ProviderInfo[] }>({ method: "GET", url: "/api/catalog" });
