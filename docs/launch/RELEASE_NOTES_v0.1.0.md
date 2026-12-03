# BaseUnicorn v0.1.0: the first public release

*Draft. Publish on launch day, after the repo is public (task 24).*

BaseUnicorn is the open-source operating system a consumer brand runs on. Every department is a team of AI agents running on [Paperclip](https://github.com/paperclipai/paperclip). You sit on the board and approve anything irreversible.

## What's in it
- **The company package** (`company/`): 12 teams, 34 agents and 106 skills. 15 hero skills are written from a real supplements brand's operations and marked `ready`; 91 are drafts we'd love help sharpening.
- **Packs**: `global-packaged-goods` (always loaded) and the first market pack, 🇮🇳 `in-food-supplements` (FSSAI, Legal Metrology, EPR, trademarks, GST, COD/RTO, quick commerce). Every rule cites a source and an as-of date; unverified rules are labelled and never block.
- **MCP servers**: `compliance-engine` (label and claims checks with citations), `supplier-graph` (supplier search over verified seeds and official registries, GSTIN check, RFQ drafts that wait for approval) and `brand-graph` (brand profile, SKUs, decisions, claims ledger).
- **The web front door**: a free brand kit (names with trademark and domain checks, positioning, spec, cost-to-MRP by channel, a cited compliance checklist, suppliers, a channel plan and a 30-day launch plan), sign-up, a brand dashboard, "Hire your company" into Paperclip, and an approval inbox.
- **One-command install**: `docker compose -f deploy/docker-compose.yml --profile core up --build`.
- **Approvals built in**: agents stop for the board before they spend money, message third parties, publish, sign or file, or change prices.

## Get started
```bash
npx paperclipai onboard --yes
git clone https://github.com/baseunicorn/baseunicorn
npx paperclipai company import ./baseunicorn/company --target new --yes
```

## Known limits
- Importing straight from a GitHub URL into Paperclip 2026.824.1 brings only the company record. Clone and import the local folder instead.
- Brand-graph uses SQLite in development; switch its Prisma provider to Postgres for production.
- Only one market pack so far. Other countries fall back to the global pack plus "check with an expert" prompts.

## Help wanted
Packs for your market, sharper skills, and verified suppliers. Start with issues labelled `good first issue` and read CONTRIBUTING.md.

## Licence
Code and package: MIT. Playbook prose: CC BY-SA 4.0. Not legal, tax or regulatory advice.
