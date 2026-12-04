## What and why
<!-- One or two sentences. Link the issue: Closes #… -->

## Type
- [ ] Pack
- [ ] Skill / agent / team
- [ ] Web app
- [ ] MCP server
- [ ] Docs / infra

## Checklist
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm content:check` pass locally
- [ ] New compliance rules have `source:` + `as_of:`, or `status: unverified`
- [ ] Anything irreversible (spend, third-party messages, publishing, signing/filing, price changes) routes through an approval
- [ ] No secrets, `.env` files, customer data or supplier PII
- [ ] No GPL/AGPL code copied; third-party notices kept
- [ ] Prisma changes use `db push` (no migration folders)
- [ ] README / `.env.example` updated if setup changed
