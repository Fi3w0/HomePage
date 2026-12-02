import type { GithubActivity, GithubCommit } from "../../shared/feeds.ts";
import { getJson, num, type Provider, type ProviderContext, ProviderError, str } from "./types.ts";

interface Day {
  date: string;
  count: number;
}

const DAY = 86_400_000;
const USER = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

const QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar { weeks { contributionDays { contributionCount date } } }
      commitContributionsByRepository(maxRepositories: 25) {
        repository { nameWithOwner defaultBranchRef { name } }
        contributions(first: 1, orderBy: { field: OCCURRED_AT, direction: DESC }) { nodes { occurredAt } }
      }
    }
  }
}`;

export function level(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Today, last 7 days and streak; today may still be in progress, so it never breaks a streak. */
export function summarize(days: Day[], now: number) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const today = isoDay(now);
  const weekAgo = isoDay(now - 7 * DAY);
  const todayCount = sorted.find((d) => d.date === today)?.count ?? 0;
  const week = sorted.filter((d) => d.date > weekAgo).reduce((s, d) => s + d.count, 0);
  let streak = todayCount > 0 ? 1 : 0;
  for (const d of sorted.filter((d) => d.date < today).reverse()) {
    if (d.count === 0) break;
    streak++;
  }
  return { today: todayCount, week, streak, sorted };
}

async function rest<T>(ctx: ProviderContext, path: string): Promise<T> {
  return getJson<T>(ctx, "GitHub", `https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${ctx.env.github.token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "homepage",
    },
  });
}

export interface RepoContributions {
  repository?: { nameWithOwner?: string; defaultBranchRef?: { name?: string } | null };
  contributions?: { nodes?: { occurredAt?: string }[] };
}

export interface ActiveRepo {
  repo: string;
  branch: string;
}

/**
 * Repos with commits in the heatmap window, most recent first. GitHub counts these on
 * the default branch, pushed or merged, so unlike the events feed it misses nothing
 * merged through a pull request and has no hours-long delay.
 */
export function activeRepos(byRepo: RepoContributions[]): ActiveRepo[] {
  return byRepo
    .map((r) => ({
      repo: r.repository?.nameWithOwner ?? "",
      branch: r.repository?.defaultBranchRef?.name ?? "main",
      last: r.contributions?.nodes?.[0]?.occurredAt ?? "",
    }))
    .filter((r) => r.repo)
    .sort((a, b) => b.last.localeCompare(a.last))
    .map(({ repo, branch }) => ({ repo, branch }));
}

interface CommitItem {
  sha?: string;
  html_url?: string;
  commit?: { message?: string; author?: { date?: string } };
}

export function toCommit(c: CommitItem, { repo, branch }: ActiveRepo): GithubCommit {
  return {
    sha: (c.sha ?? "").slice(0, 7),
    message: (c.commit?.message ?? "").split("\n")[0]?.slice(0, 96) ?? "",
    repo: repo.split("/")[1] ?? repo,
    url: c.html_url ?? `https://github.com/${repo}`,
    branch,
    at: c.commit?.author?.date,
  };
}

/** Up to three commits per repo, repos ordered by their newest commit, `limit` in all. */
export function mergeCommits(perRepo: GithubCommit[][], limit: number): GithubCommit[] {
  const newest = (list: GithubCommit[]) => list[0]?.at ?? "";
  return perRepo
    .filter((list) => list.length)
    .sort((a, b) => newest(b).localeCompare(newest(a)))
    .flat()
    .slice(0, limit);
}

async function recentCommits(
  ctx: ProviderContext,
  user: string,
  repos: ActiveRepo[],
  limit: number,
): Promise<GithubCommit[]> {
  if (limit === 0) return [];
  const perRepo = await Promise.all(
    repos.slice(0, limit).map(async (r) => {
      const items = await rest<CommitItem[]>(
        ctx,
        `/repos/${r.repo}/commits?sha=${encodeURIComponent(r.branch)}&per_page=3&author=${user}`,
      ).catch(() => []);
      return (Array.isArray(items) ? items : []).map((c) => toCommit(c, r));
    }),
  );
  return mergeCommits(perRepo, limit);
}

export const github: Provider<GithubActivity> = {
  id: "github",
  ttlMs: 5 * 60_000,
  requires: (env) => (env.github.token ? [] : ["GITHUB_TOKEN"]),
  async fetch(options, ctx) {
    const user = str(options, "user") || ctx.env.github.user;
    if (!USER.test(user)) throw new ProviderError("config", "Set a GitHub user");
    const weeks = num(options, "weeks", 14);
    const now = Date.now();

    const graph = await getJson<{
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: { weeks?: unknown[] };
            commitContributionsByRepository?: RepoContributions[];
          };
        };
      };
      errors?: { message: string }[];
    }>(ctx, "GitHub", "https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ctx.env.github.token}`,
        "Content-Type": "application/json",
        "User-Agent": "homepage",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          login: user,
          from: new Date(now - weeks * 7 * DAY).toISOString(),
          to: new Date(now).toISOString(),
        },
      }),
    });
    if (graph.errors?.length)
      throw new ProviderError("config", graph.errors[0]?.message ?? "GitHub query failed");

    const days: Day[] = [];
    const calendarWeeks = (graph.data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? []) as {
      contributionDays: { contributionCount: number; date: string }[];
    }[];
    for (const w of calendarWeeks)
      for (const d of w.contributionDays) days.push({ date: d.date, count: d.contributionCount });

    const { today, week, streak, sorted } = summarize(days, now);
    const cells = weeks * 7;
    const heatmap = sorted.slice(-cells).map((d) => level(d.count));
    while (heatmap.length < cells) heatmap.unshift(0);

    const repos = activeRepos(
      graph.data?.user?.contributionsCollection?.commitContributionsByRepository ?? [],
    );
    const commits = await recentCommits(ctx, user, repos, num(options, "commits", 6));
    return { user, today, week, streak, heatmap, commits };
  },
};
