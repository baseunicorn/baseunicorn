---
description: Lint the company package and test-import it into a local Paperclip
---
1. Run `bash scripts/verify-package.sh` and fix every error.
2. If Paperclip is running (`curl -s localhost:3100/api/health`), run `npx paperclipai company import ./company --target new --yes --dry-run`, then for real. Report the counts of teams, agents and skills.
Note: Paperclip's embedded Postgres refuses to run as root, so use a normal user.
