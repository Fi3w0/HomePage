import type { FeedErrorKind } from "../../shared/api.ts";
import type { WidgetOptions } from "../../shared/widgets.ts";
import type { Env } from "../env.ts";

export interface ProviderContext {
  env: Env;
  signal: AbortSignal;
  /** Injected so tests can answer requests without the network. */
  fetch: typeof fetch;
}

export interface Provider<D = unknown> {
  id: string;
  /** How long a result stays fresh. */
  ttlMs: number;
  /** Env vars this provider needs; empty when it works without any. */
  requires(env: Env): string[];
  fetch(options: WidgetOptions, ctx: ProviderContext): Promise<D>;
}

export class ProviderError extends Error {
  constructor(
    readonly kind: FeedErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/** Maps an HTTP status from an upstream API to a typed provider error. */
export function httpError(service: string, status: number): ProviderError {
  if (status === 401 || status === 403)
    return new ProviderError("auth", `${service} rejected the key (${status})`);
  if (status === 404) return new ProviderError("config", `${service} could not find that account (404)`);
  if (status === 429) return new ProviderError("upstream", `${service} rate limit hit (429)`);
  return new ProviderError("upstream", `${service} answered ${status}`);
}

export async function getJson<T = unknown>(
  ctx: ProviderContext,
  service: string,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await ctx.fetch(url, { ...init, signal: ctx.signal });
  } catch (e) {
    if (ctx.signal.aborted) throw new ProviderError("upstream", `${service} timed out`);
    throw new ProviderError("upstream", `${service} unreachable: ${(e as Error).message}`);
  }
  if (!res.ok) throw httpError(service, res.status);
  return (await res.json()) as T;
}

export function str(options: WidgetOptions, key: string): string {
  const v = options[key];
  return typeof v === "string" ? v.trim() : "";
}

export function num(options: WidgetOptions, key: string, fallback: number): number {
  const v = options[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export function bool(options: WidgetOptions, key: string, fallback: boolean): boolean {
  const v = options[key];
  return typeof v === "boolean" ? v : fallback;
}

export function strings(options: WidgetOptions, key: string): string[] {
  const v = options[key];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
