#!/bin/sh
# deploy/start.sh web | engine — the two commands of the one BaseUnicorn image.
# Both apply the schema first with `prisma db push` (never `migrate`, CLAUDE.md rule 1); it is a no-op when nothing changed.
set -e
cd /app
push() { packages/core/node_modules/.bin/prisma db push --skip-generate --schema packages/core/prisma/schema.prisma; }

case "${1:-web}" in
  web)
    # A blank AUTH_SECRET (fresh `cp .env.example .env`) gets a random one per start so sign-in works out of the box;
    # set AUTH_SECRET in .env to keep sessions across restarts.
    export AUTH_SECRET="${AUTH_SECRET:-$(openssl rand -base64 32)}"
    push
    exec node apps/web/.next/standalone/apps/web/server.js
    ;;
  engine)
    [ -n "$ANTHROPIC_API_KEY" ] || echo "[engine] ANTHROPIC_API_KEY is not set: the queue runs, but agent tasks will fail until you add it." >&2
    push
    cd packages/engine
    exec ./node_modules/.bin/tsx src/worker.ts
    ;;
  *)
    echo "usage: start.sh web|engine" >&2
    exit 64
    ;;
esac
