# Build context: repository root (see deploy/docker-compose.yml). One image; ARCHITECTURE §10.5.
FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @baseunicorn/web build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
# Next standalone server (includes the traced workspace packages) + static assets.
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
# Prisma schema + CLI so `db push` can run at start (never `migrate`).
COPY --from=build /app/packages/core/prisma ./packages/core/prisma
RUN npm i -g prisma@6.19.3 >/dev/null
EXPOSE 3000
# A blank AUTH_SECRET (fresh `cp .env.example .env`) gets a random one per container start, so sign-in works
# out of the box; set AUTH_SECRET in .env to keep sessions across restarts.
CMD ["sh", "-c", "export AUTH_SECRET=\"${AUTH_SECRET:-$(openssl rand -base64 32)}\" && prisma db push --skip-generate --schema packages/core/prisma/schema.prisma && node apps/web/server.js"]
