# Build context: repository root (see deploy/docker-compose.yml).
FROM node:25-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @baseunicorn/web build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
WORKDIR /app/web
# `prisma db push` keeps the schema in sync (never `migrate dev`), then serve.
CMD ["sh", "-c", "npx prisma db push --skip-generate && npx next start -p ${PORT}"]
