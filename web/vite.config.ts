import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

// The Bun server answers /api; in dev Vite proxies to it (API_PORT, default 3000).
const api = `http://localhost:${process.env.API_PORT ?? "3000"}`;

export default defineConfig({
  root: import.meta.dirname,
  plugins: [svelte()],
  server: {
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { "/api": { target: api, changeOrigin: false } },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2023",
  },
});
