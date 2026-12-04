# company/ — content rules

Agents, teams, skills and packs in `baseunicorn/v1` front-matter (ARCHITECTURE §9). Validate with `pnpm content:check`; compile with `pnpm content:build`.

- Read one skill at a time. Don't load the whole folder (106 skills).
- Skills read like an experienced operator wrote them: steps, real numbers, decision rules, checklists, no fluff.
- Any skill that spends money, messages a third party, publishes, signs or changes prices says the founder approves it.
- Pack rules need `source:` + `as_of:`; uncited = `status: unverified`. Labels and claims are safety-critical.
- India-only content goes in `packs/in-*` or skills prefixed `in-`. Core skills stay country-neutral.
- Use the slash commands: `/new-skill`, `/new-agent`, `/new-pack`, `/verify-package`.
