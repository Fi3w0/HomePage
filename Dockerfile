# homepage v2: Bun + Hono server, Svelte web app built by Vite.

# Build stage: every package, then the web app.
FROM oven/bun:1.4.5-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY tsconfig.json ./
COPY shared ./shared
COPY web ./web
RUN bunx vite build --config web/vite.config.ts

# Runtime: the server, shared code and the built web app; no dev packages.
FROM oven/bun:1.4.5-alpine
WORKDIR /app
# Time zones, so TZ (Europe/Madrid) decides what "today" means for the memory.
RUN apk add --no-cache tzdata
ENV NODE_ENV=production PORT=3000 DATA_DIR=/app/data WEB_DIR=/app/web/dist
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY shared ./shared
COPY server ./server
COPY --from=build /app/web/dist ./web/dist

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["bun", "server/main.ts"]
