import type { Env } from "../env.ts";

// Sign in with Discord: OAuth2 authorization code with the `identify` scope.
// Only the user's id is read, and only ids on the allowlist become admin.
// https://docs.discord.com/developers/topics/oauth2

type Config = Env["discordLogin"];

export const discordReady = (c: Config) => !!(c.clientId && c.clientSecret && c.adminIds.length);

export function authorizeUrl(c: Config, redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: c.clientId,
    scope: "identify",
    redirect_uri: redirectUri,
    state,
  });
  return `${c.base}/oauth2/authorize?${q}`;
}

const basic = (c: Config) => `Basic ${btoa(`${c.clientId}:${c.clientSecret}`)}`;
const TIMEOUT_MS = 10_000;

/** Trades the code for an access token. The token endpoint only takes form bodies. */
export async function exchangeCode(
  c: Config,
  code: string,
  redirectUri: string,
  f: typeof fetch,
): Promise<string> {
  const res = await f(`${c.base}/api/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: basic(c) },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: unknown };
  if (!res.ok || typeof data.access_token !== "string")
    throw new Error(`token exchange failed (${res.status})`);
  return data.access_token;
}

export async function userId(c: Config, token: string, f: typeof fetch): Promise<string> {
  const res = await f(`${c.base}/api/users/@me`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: unknown };
  if (!res.ok || typeof data.id !== "string" || !/^\d{1,25}$/.test(data.id))
    throw new Error(`user lookup failed (${res.status})`);
  return data.id;
}

/** The site only needed the id once; the token is thrown away. */
export function revoke(c: Config, token: string, f: typeof fetch): Promise<unknown> {
  return f(`${c.base}/api/oauth2/token/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: basic(c) },
    body: new URLSearchParams({ token, token_type_hint: "access_token" }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => undefined);
}
