# @baseunicorn/web

The BaseUnicorn web app (Next.js App Router): marketing, free tools, brand kit, sign-in and the brand cockpit.
Domain logic lives in [`packages/core`](../../packages/core); this app only renders and routes. See [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) §11 for the app map.

```bash
pnpm dev      # from the repo root: http://localhost:3000
pnpm build    # standalone server in .next/standalone (used by deploy/Dockerfile and the desktop app)
```
