import type { Env } from "../env.ts";
import { bool, type Provider, ProviderError, strings } from "./types.ts";

export interface Container {
  name: string;
  image: string;
  up: boolean;
  uptime: string;
}

export interface DockerData {
  running: number;
  stopped: number;
  /** Sum of running containers, percent of one core. Absent when stats are off. */
  cpu?: number;
  /** Sum of running containers, GiB. */
  ram?: number;
  containers: Container[];
}

interface ApiContainer {
  Id: string;
  Names?: string[];
  Image?: string;
  State?: string;
  Status?: string;
}

export interface ApiStats {
  cpu_stats?: { cpu_usage?: { total_usage?: number }; system_cpu_usage?: number; online_cpus?: number };
  precpu_stats?: { cpu_usage?: { total_usage?: number }; system_cpu_usage?: number };
  memory_stats?: { usage?: number; limit?: number };
}

export async function dockerGet<T>(env: Env, path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`http://localhost${path}`, {
      unix: env.dockerSocket,
      headers: { Host: "localhost" },
      signal,
    });
  } catch (e) {
    throw new ProviderError("unavailable", `Docker socket not reachable: ${(e as Error).message}`);
  }
  if (!res.ok) throw new ProviderError("upstream", `Docker answered ${res.status}`);
  return (await res.json()) as T;
}

/** CPU percent of one core, from a single non-streamed stats sample. */
export function cpuPercent(s: ApiStats): number {
  const cpu = (s.cpu_stats?.cpu_usage?.total_usage ?? 0) - (s.precpu_stats?.cpu_usage?.total_usage ?? 0);
  const sys = (s.cpu_stats?.system_cpu_usage ?? 0) - (s.precpu_stats?.system_cpu_usage ?? 0);
  if (sys <= 0 || cpu < 0) return 0;
  return (cpu / sys) * (s.cpu_stats?.online_cpus ?? 1) * 100;
}

/** "Up 4 days" -> "4d", "Exited (137) 8 days ago" -> "8d", "Up About an hour" -> "1h". */
export function shortUptime(status: string): string {
  if (/about a minute/i.test(status)) return "1m";
  if (/about an hour/i.test(status)) return "1h";
  const m = status.match(/(\d+)\s*(second|minute|hour|day|week|month|year)/i);
  if (!m) return "";
  const unit = { second: "s", minute: "m", hour: "h", day: "d", week: "w", month: "mo", year: "y" }[
    (m[2] ?? "").toLowerCase() as "second"
  ];
  return `${m[1]}${unit}`;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export const docker: Provider<DockerData> = {
  id: "docker",
  ttlMs: 30_000,
  requires: () => [],
  async fetch(options, ctx) {
    const hidden = new Set(strings(options, "hide"));
    const showStopped = bool(options, "stopped", true);
    const all = await dockerGet<ApiContainer[]>(ctx.env, "/containers/json?all=true", ctx.signal);
    const visible = all.filter((c) => !hidden.has((c.Names?.[0] ?? "").replace(/^\//, "")));
    const containers: Container[] = visible
      .map((c) => ({
        name: (c.Names?.[0] ?? "").replace(/^\//, ""),
        image: c.Image ?? "",
        up: c.State === "running",
        uptime: shortUptime(c.Status ?? ""),
      }))
      .filter((c) => showStopped || c.up)
      .sort((a, b) => Number(b.up) - Number(a.up) || a.name.localeCompare(b.name));

    const data: DockerData = {
      running: visible.filter((c) => c.State === "running").length,
      stopped: visible.filter((c) => c.State !== "running").length,
      containers,
    };
    if (!bool(options, "stats", true)) return data;

    const stats = await Promise.allSettled(
      visible
        .filter((c) => c.State === "running")
        .map((c) => dockerGet<ApiStats>(ctx.env, `/containers/${c.Id}/stats?stream=false`, ctx.signal)),
    );
    let cpu = 0;
    let ram = 0;
    for (const s of stats) {
      if (s.status !== "fulfilled") continue;
      cpu += cpuPercent(s.value);
      ram += s.value.memory_stats?.usage ?? 0;
    }
    return { ...data, cpu: round1(cpu), ram: round1(ram / 1024 ** 3) };
  },
};
