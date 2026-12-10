# Build context: repository root (see deploy/docker-compose.yml). One image, two commands (ARCHITECTURE §10.5):
#   web     Next.js standalone server on :3000 (default)
#   engine  agent worker over the Postgres job queue (deploy/start.sh engine)
FROM node:26-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @baseunicorn/web build \
 && cp -r apps/web/.next/static apps/web/.next/standalone/apps/web/.next/static

FROM node:26-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
# The whole built workspace: the web server runs from the standalone output, the engine runs its TypeScript
# with tsx against the installed workspace packages, and the Prisma CLI is the one pinned in packages/core.
COPY --from=build /app /app
RUN chmod +x deploy/start.sh
EXPOSE 3000
ENTRYPOINT ["deploy/start.sh"]
CMD ["web"]
