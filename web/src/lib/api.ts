import type { State } from "../../../shared/api.ts";

export async function loadState(): Promise<State> {
  const res = await fetch("/api/state", { credentials: "same-origin" });
  if (!res.ok) throw new Error(`state request failed (${res.status})`);
  return (await res.json()) as State;
}
