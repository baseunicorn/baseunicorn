# Build context: repository root (see deploy/docker-compose.yml).
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @baseunicorn/web build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
WORKDIR /app/web
# `prisma db push` keeps the schema in sync (never `migrate dev`), then serve.
# A blank AUTH_SECRET (fresh `cp .env.example .env`) gets a random one per container start, so sign-in works
# out of the box; set AUTH_SECRET in .env to keep sessions across restarts.
CMD ["sh", "-c", "export AUTH_SECRET=\"${AUTH_SECRET:-$(openssl rand -base64 32)}\" && npx prisma db push --skip-generate && npx next start -p ${PORT}"]
