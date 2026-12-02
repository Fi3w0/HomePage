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

const MESSAGES: Record<string, string> = {
  login_required: "signed out: sign in again",
  bad_origin: "request refused (origin)",
  too_large: "too large to save",
  last_board: "the last board can't be removed",
  id_taken: "it already exists",
  not_found: "it no longer exists",
  wrong_password: "wrong password",
  too_many_attempts: "too many attempts: wait 15 minutes",
  no_admin_password: "editing is off: no admin password is set on the server",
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

/** A same-site path to go to after signing in, or the fallback. */
export function safeNext(value: string | null, fallback = "/settings"): string {
  return value && /^\/(?![/\\])/.test(value) ? value : fallback;
}
