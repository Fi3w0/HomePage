export {};

// Screenshots a page with headless Chrome over the DevTools protocol, waiting
// until images have loaded (plain `--screenshot` hangs on the live stream).
//
//   bun scripts/shot.ts <url> <out.png> [width=1600] [height=2000]
//
// CHROME overrides the browser path. SHOT_PASSWORD signs in first (a throwaway
// local password, never the real one). Prints any image that failed to load.

const [url, out, width = "1600", height = "2000"] = process.argv.slice(2);
if (!url || !out) {
  console.error("usage: bun scripts/shot.ts <url> <out.png> [width] [height]");
  process.exit(2);
}

const CHROME =
  process.env.CHROME ??
  (process.platform === "darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");
const port = 9300 + Math.floor(Math.random() * 500);
const profile = `${process.env.TMPDIR ?? "/tmp"}/homepage-shot-${port}`;

const chrome = Bun.spawn(
  [
    CHROME,
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    `--window-size=${width},${height}`,
    "about:blank",
  ],
  { stdout: "ignore", stderr: "ignore" },
);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function target(): Promise<string> {
  for (let i = 0; i < 50; i++) {
    try {
      const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
        type: string;
        webSocketDebuggerUrl: string;
      }[];
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(100);
  }
  throw new Error("chrome did not start");
}

try {
  const ws = new WebSocket(await target());
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let next = 0;
  const pending = new Map<number, (v: Record<string, unknown>) => void>();
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(String(e.data)) as { id?: number; result?: Record<string, unknown> };
    if (msg.id !== undefined) pending.get(msg.id)?.(msg.result ?? {});
  });
  const send = (method: string, params: Record<string, unknown> = {}) =>
    new Promise<Record<string, unknown>>((resolve) => {
      const id = ++next;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression: string) =>
    (
      (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result as {
        value: unknown;
      }
    ).value;

  await send("Page.enable");
  const password = process.env.SHOT_PASSWORD;
  if (password) {
    await send("Page.navigate", { url: new URL("/api/health", url).href });
    await sleep(500);
    const status = await evaluate(
      `fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: ${JSON.stringify(password)} }) }).then((r) => r.status)`,
    );
    if (status !== 200) throw new Error(`login failed (${String(status)})`);
  }
  await send("Page.navigate", { url });
  // Wait for the app to render and every image to settle (max ~10 s).
  for (let i = 0; i < 50; i++) {
    await sleep(200);
    const ready = await evaluate(
      "document.querySelector('.grid, .s-group, .s-login__panel') !== null && [...document.images].every((i) => i.complete)",
    );
    if (ready) break;
  }
  await sleep(400);
  const broken = (await evaluate(
    "[...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.slice(0, 90))",
  )) as string[];
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await Bun.write(out, Buffer.from(String(shot.data), "base64"));
  console.log(`saved ${out}${broken.length ? `; images that failed: ${broken.join(", ")}` : ""}`);
  ws.close();
} finally {
  chrome.kill();
  await chrome.exited;
  await Bun.$`rm -rf ${profile}`.quiet().nothrow();
}
