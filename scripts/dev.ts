export {};

// Runs the Bun server (hot reload) and the Vite dev server together.
// Open the Vite URL; it proxies /api to the server. Ctrl+C stops both.

const apiPort = process.env.API_PORT ?? "3000";
const env = { ...process.env, PORT: apiPort, API_PORT: apiPort };

const procs = [
  Bun.spawn(["bun", "--hot", "server/main.ts"], { env, stdout: "inherit", stderr: "inherit" }),
  Bun.spawn(["bunx", "vite", "--config", "web/vite.config.ts"], {
    env,
    stdout: "inherit",
    stderr: "inherit",
  }),
];

const stop = () => {
  for (const p of procs) p.kill();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await Promise.race(procs.map((p) => p.exited));
stop();
