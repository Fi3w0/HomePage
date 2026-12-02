import { describe, expect, test } from "bun:test";
import { cpuPercent, shortUptime } from "./docker.ts";
import { activeRepos, level, mergeCommits, summarize, toCommit } from "./github.ts";
import { toTrack } from "./listenbrainz.ts";
import { decode, parseFeed } from "./news.ts";
import { previewUrl } from "./twitch.ts";
import { httpError } from "./types.ts";
import { toItem } from "./wishlist.ts";

describe("github", () => {
  test("levels", () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10].map(level)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });

  test("today in progress does not break the streak", () => {
    const now = Date.parse("2026-12-02T12:00:00Z");
    const days = [
      { date: "2026-11-28", count: 0 },
      { date: "2026-11-29", count: 2 },
      { date: "2026-11-30", count: 1 },
      { date: "2026-12-01", count: 4 },
      { date: "2026-12-02", count: 0 },
    ];
    expect(summarize(days, now)).toMatchObject({ today: 0, week: 7, streak: 3 });
    days[4] = { date: "2026-12-02", count: 2 };
    expect(summarize(days, now)).toMatchObject({ today: 2, week: 9, streak: 4 });
  });
});

describe("github commits", () => {
  test("repos come newest first, with their default branch", () => {
    const repos = activeRepos([
      {
        repository: { nameWithOwner: "me/old", defaultBranchRef: { name: "main" } },
        contributions: { nodes: [{ occurredAt: "2026-11-27T08:00:00Z" }] },
      },
      {
        repository: { nameWithOwner: "me/wm", defaultBranchRef: { name: "master" } },
        contributions: { nodes: [{ occurredAt: "2026-12-02T08:00:00Z" }] },
      },
      { repository: { nameWithOwner: "me/empty", defaultBranchRef: null }, contributions: { nodes: [] } },
      { repository: {} },
    ]);
    expect(repos).toEqual([
      { repo: "me/wm", branch: "master" },
      { repo: "me/old", branch: "main" },
      { repo: "me/empty", branch: "main" },
    ]);
  });

  test("repos ordered by their newest commit, capped at the limit", () => {
    const c = (repo: string, at: string) =>
      toCommit(
        { sha: `${repo}0000000`, commit: { message: `${repo}\nbody`, author: { date: at } } },
        { repo: `me/${repo}`, branch: "main" },
      );
    const merged = mergeCommits(
      [
        [c("a", "2026-12-02T04:00:00Z"), c("a", "2026-12-01T04:00:00Z")],
        [],
        [c("b", "2026-12-02T06:00:00Z"), c("b", "2026-12-02T05:00:00Z")],
      ],
      3,
    );
    expect(merged.map((m) => [m.repo, m.at])).toEqual([
      ["b", "2026-12-02T06:00:00Z"],
      ["b", "2026-12-02T05:00:00Z"],
      ["a", "2026-12-02T04:00:00Z"],
    ]);
    expect(merged[0]?.message).toBe("b");
    expect(merged[0]?.sha).toBe("b000000");
  });
});

describe("listenbrainz", () => {
  // Shape from a real /1/user/<name>/listens answer (trimmed).
  const listen = {
    listened_at: 1771414109,
    track_metadata: {
      artist_name: "Röyksopp",
      track_name: "Some Resolve",
      release_name: "Profound Mysteries",
      additional_info: { submission_client: "navidrome" },
      mbid_mapping: {
        caa_id: 32916450708,
        caa_release_mbid: "f1418001-7f1e-46af-bfdb-95faeded8841",
        recording_mbid: "30d08f4c-d825-4ae1-b79c-44242cddd7c0",
        url_rels: [
          { type: "free streaming", url: "https://www.deezer.com/track/1787299817" },
          { type: "free streaming", url: "https://open.spotify.com/track/7H7RaiZoTNPwjNLygV4fXQ" },
        ],
      },
    },
  };

  test("cover art from the Cover Art Archive and a Spotify link", () => {
    expect(toTrack(listen)).toEqual({
      song: "Some Resolve",
      artist: "Röyksopp",
      album: "Profound Mysteries",
      art: "https://coverartarchive.org/release/f1418001-7f1e-46af-bfdb-95faeded8841/32916450708-500.jpg",
      url: "https://open.spotify.com/track/7H7RaiZoTNPwjNLygV4fXQ",
      playedAt: "2026-02-18T11:28:29.000Z",
    });
  });

  test("now playing has no mapping: no art (looked up later), no time", () => {
    expect(toTrack({ track_metadata: { track_name: "Song", artist_name: "Artist" } })).toEqual({
      song: "Song",
      artist: "Artist",
      album: "",
      art: "",
      url: undefined,
      playedAt: undefined,
    });
  });
});

describe("news", () => {
  test("decodes entities, CDATA and tags", () => {
    expect(decode("<![CDATA[A &amp; B]]> &#x27;c&#39; <b>d</b>")).toBe("A & B 'c' d");
  });

  test("parses RSS and Atom, skips non-http links", () => {
    const rss = `<rss><channel>
      <item><title>One</title><link>https://a.test/1</link><pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>Bad</title><link>javascript:x</link></item>
    </channel></rss>`;
    const atom = `<feed><entry><title type="html">Two</title><link rel="alternate" href="https://b.test/2"/>
      <updated>2026-12-01T11:00:00Z</updated></entry></feed>`;
    expect(parseFeed(rss, "a")).toEqual([
      { title: "One", url: "https://a.test/1", source: "a", at: Date.parse("2026-12-01T10:00:00Z") },
    ]);
    expect(parseFeed(atom, "b")).toEqual([
      { title: "Two", url: "https://b.test/2", source: "b", at: Date.parse("2026-12-01T11:00:00Z") },
    ]);
  });
});

describe("docker", () => {
  test("short uptime", () => {
    expect(shortUptime("Up 4 days")).toBe("4d");
    expect(shortUptime("Up About an hour")).toBe("1h");
    expect(shortUptime("Exited (137) 8 weeks ago")).toBe("8w");
    expect(shortUptime("Created")).toBe("");
  });

  test("cpu percent from one sample", () => {
    const s = {
      cpu_stats: { cpu_usage: { total_usage: 300 }, system_cpu_usage: 2000, online_cpus: 4 },
      precpu_stats: { cpu_usage: { total_usage: 100 }, system_cpu_usage: 1000 },
    };
    expect(cpuPercent(s)).toBe(80);
    expect(cpuPercent({})).toBe(0);
  });
});

test("wishlist item prices", () => {
  expect(
    toItem(1, {
      name: "G",
      price_overview: { final_formatted: "$5", initial_formatted: "$10", discount_percent: 50 },
    }),
  ).toMatchObject({ name: "G", price: "$5", priceOriginal: "$10", discount: 50 });
  expect(toItem(2, { is_free: true })).toMatchObject({ price: "free", discount: null });
  expect(toItem(3, null)).toMatchObject({ name: "App 3", price: null });
});

test("http errors are typed", () => {
  expect(httpError("X", 401).kind).toBe("auth");
  expect(httpError("X", 403).kind).toBe("auth");
  expect(httpError("X", 404).kind).toBe("config");
  expect(httpError("X", 500).kind).toBe("upstream");
});

test("twitch preview url fills the size template", () => {
  const t = "https://static-cdn.jtvnw.net/previews-ttv/live_user_kelp-{width}x{height}.jpg";
  expect(previewUrl(t, 600_000)).toBe(
    "https://static-cdn.jtvnw.net/previews-ttv/live_user_kelp-640x360.jpg?t=2",
  );
  expect(previewUrl("http://evil/x.jpg")).toBeUndefined();
});
