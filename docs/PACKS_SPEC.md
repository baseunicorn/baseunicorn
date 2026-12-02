# Packs spec

A **pack** holds everything that changes by country × category: rules, required licences, label wording, channel specifics and tax. The core stays neutral.

## Naming
`<iso2-lowercase>-<category>`, for example `in-food-supplements`, `in-beauty`, `us-supplements`, `uk-beauty`. `global-packaged-goods` is always loaded.

## Layout
```
packs/<slug>/
  PACK.md             front-matter: name, description, country, category, version, as_of, maintainer
  rules/*.yaml        list of rules (schema below)
  references/         optional: summaries of primary sources, checklists, templates
  skills.md           optional: list of pack-specific skills (prefixed with the country code, e.g. in-)
```

## Rule schema (YAML)
```yaml
- id: IN-FSSAI-LBL-001          # COUNTRY-AREA-TYPE-NNN, unique and permanent
  title: short human title
  rule: plain-language statement (optional if check is self-explanatory)
  severity: blocker | major | minor
  check: machine hint — fields that must exist / conditions (compliance-engine parses simple forms)
  applies_to: [supplements]     # optional sub-category filter
  source: https://primary-source  # REQUIRED
  as_of: YYYY-MM-DD               # REQUIRED
  status: verified | unverified | baseline
```
Rules:
- `status: verified` only after someone has checked the rule against the primary source. Record who checked it in the PR.
- `unverified` rules are shown to users as "check with an expert". They never block anything.
- When a regulation changes, add a new rule ID and mark the old one `superseded_by:`.

## v0.1 packs
- `global-packaged-goods`: done (baseline)
- `in-food-supplements`: rules drafted from research. **P0: verify the top 10 rules against the primary FSSAI and Legal Metrology texts before launch.**

## Next packs (weeks 2–4)
- `in-beauty`: Cosmetics Rules 2020, loan licence (COS-6/COS-8), labelling, claims
- `us-supplements`: FDA DSHEA, Supplement Facts, FTC claims, Prop 65 (CA)
- `us-beauty`: MoCRA registration and listing, labelling, FTC
- `uk-eu-beauty`: CPNP/SCPN, responsible person, labelling

Community contribution: one PR per pack. A pack needs at least 10 cited rules and a reviewer from that market.
