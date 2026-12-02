import { getContext, setContext } from "svelte";
import type { ProviderInfo, State } from "../../../shared/api.ts";
import type { EditSession } from "../editor/session.svelte.ts";

// What every settings page needs: the live state, the edit session that
// saves changes, and which data providers have their keys.

export interface SettingsCtx {
  readonly state: State;
  readonly session: EditSession;
  readonly providers: ProviderInfo[];
  go(path: string): void;
}

const KEY = Symbol("settings");

export const setSettings = (ctx: SettingsCtx) => setContext(KEY, ctx);
export function getSettings(): SettingsCtx {
  const ctx = getContext<SettingsCtx | undefined>(KEY);
  if (!ctx) throw new Error("settings context missing");
  return ctx;
}
