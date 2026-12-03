# Contributing to BaseUnicorn

Thanks for helping. BaseUnicorn gets better when operators write down what actually works. Numbers beat adjectives.

## Ways to contribute
| You want to… | Start here |
|---|---|
| Add a country × category pack | [Add a pack](#add-a-pack) |
| Sharpen or write a skill | [Add or improve a skill](#add-or-improve-a-skill) |
| Add a verified supplier | Append a row to `packages/core/data/suppliers.csv` (then run `pnpm content:build`) with a licence number we can check |
| Fix a bug in the web app, engine or MCP server | [Code changes](#code-changes) |
| Not sure yet | Pick an issue labelled `good first issue`, or open a Discussion |

## Folder conventions
```
company/                       Content: agents, teams, skills, packs (markdown)
  COMPANY.md
  teams/<team>/TEAM.md          front-matter: name, description, slug, manager, includes, tags
  agents/<agent>/AGENTS.md      front-matter: name, title, reportsTo (agent slug or null), skills (list)
  skills/<skill>/SKILL.md       front-matter: name (= folder name), description
  packs/<country>-<category>/   PACK.md, rules/*.yaml, references/*.md
apps/web/                      Next.js App Router + Tailwind (marketing, free tools, cockpit, API routes)
packages/core/                 Domain logic + data: Zod schemas, kit, compliance, runtime capabilities, the Prisma schema
packages/engine/               Agent loop, approvals, Postgres job queue, scheduler (Phase 1)
packages/connectors/           One folder per integration (Shopify first, Phase 4)
packages/mcp/                  MCP server exporting core tools
docs/                          ARCHITECTURE (source of truth), build plan, decisions, specs
```

Naming: folders are `kebab-case`. India-specific skills start with `in-` and India packs with `in-`. The core stays country-neutral, so put market-specific rules in a pack, not in a core skill.

## Add a pack
1. Copy the shape of `company/packs/in-food-supplements/` (spec: [`docs/PACKS_SPEC.md`](docs/PACKS_SPEC.md)). In Claude Code you can run `/new-pack`.
2. Write **at least 10 rules**. Every rule needs `id`, `severity`, `status`, a `source:` URL to the primary text (statute, regulator page, gazette) and an `as_of:` date.
3. If you can't cite a rule, set `status: unverified`. Unverified rules never block and are shown as "check with an expert".
4. Get it reviewed by someone who operates in that market, and name them (with their OK) in the PR.
5. Reference prose in `references/` is CC BY-SA 4.0. Add the licence line at the top.

## Add or improve a skill
1. Start from [`docs/SKILL_TEMPLATE.md`](docs/SKILL_TEMPLATE.md) (or `/new-skill`).
2. Write it the way an experienced operator would brief a new hire: concrete steps, real numbers, decision rules and a checklist. No generic marketing talk.
3. **Anything irreversible goes through an approval.** If the skill spends money, messages a third party, publishes, signs, files or changes a price, the step must say "request founder approval" and stop until it's granted.
4. If you adapted content from another MIT project, credit it in a `source:` front-matter field.

## Code changes
```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm content:check   # validates company/ (pnpm content:build recompiles it)
```
- Shared types live in **Zod**. Infer TypeScript types from the schemas.
- Background jobs use the Postgres job queue in `packages/engine` (no Redis). Mode differences (cloud / desktop / self-host) go through `packages/core/src/runtime.ts` capabilities only.
- Database: `prisma db push` only. **Never** `prisma migrate dev`, and don't commit migration folders.
- Model stack is fixed: Claude Haiku for extraction, classification and bulk work, and Claude Sonnet for tool use and reasoning. Please don't send PRs that swap providers.
- Don't scrape sites against their terms. Use official APIs, MCP servers, deep links or user-assisted browsing.
- Only copy code from MIT, BSD, Apache or MPL projects, and keep their notices. **No GPL/AGPL code**: integrate those as separate services ([`docs/LICENSING.md`](docs/LICENSING.md)).

## PR checklist
- [ ] One focused change per PR, with a clear title (`feat(pack): …`, `fix(web): …`, `docs: …`)
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm content:check` pass locally
- [ ] Every new compliance rule has `source:` + `as_of:`, or `status: unverified`
- [ ] Irreversible actions route through an approval
- [ ] No secrets, `.env` files, real customer data or supplier PII
- [ ] Docs updated if behaviour or setup changed (`README.md`, `.env.example`)

## Licence of contributions
By contributing you agree that your code is released under [MIT](LICENSE) and your playbook prose under [CC BY-SA 4.0](LICENSE-CONTENT.md).

## Conduct
This project follows our [Code of Conduct](CODE_OF_CONDUCT.md).
