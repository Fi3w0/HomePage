/** A same-site path to go to after signing in, or the fallback. Blocks //host and /\host. */
export function safeNext(value: string | null | undefined, fallback = "/settings"): string {
  return value && value.length <= 500 && /^\/(?![/\\])/.test(value) ? value : fallback;
}
