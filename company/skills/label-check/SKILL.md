---
name: Label check
slug: label-check
description: Check a product label (artwork, PDF, photo or structured fields) against the rules of every applicable pack, and return cited findings before artwork goes to print or a listing goes live.
status: ready
packs:
  - global-packaged-goods
  - in-food-supplements
tools: []
approval: required before artwork is released to the printer
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Label check

## When to use
- A new label or a change to an existing label (formula, pack size, claims, address, MRP)
- Before any listing goes live on a new channel. Marketplaces may need extra declarations.
- When a pack's rules change. Re-run for all live SKUs.

## Inputs
- Label: a photo, PDF or artwork export. If it's an image, extract text and fields with a Haiku extraction step into `label_json` (schema in `mcp/compliance-engine`).
- SKU facts from the brand graph: category, net quantity and unit, MRP, manufacturer, packer and marketer details, batch and date formats, ingredients, nutrition, claims.
- Country and category, which select the packs.

## Steps
1. Resolve packs: always `global-packaged-goods`, plus `<country>-<category>`. If there is no matching pack, warn: "pack coming soon — only general rules checked".
2. Call `compliance-engine.check_label(packs, label_json)`.
3. For each finding, add a plain-language fix and the exact wording to change.
4. Run `claims-check` on every claim (for example "high protein", "boosts immunity", "dermatologist tested").
5. Produce the report.

## Decision rules
- **Blocker:** a mandatory declaration is missing or wrong, or a disallowed claim is present. Do not print, do not list.
- **Major:** a format or size problem, or a claim that needs substantiation. Fix before print.
- **Minor:** best practice only.
- Any rule with `status: unverified` in the pack is reported as "check with consultant", never as a blocker.

## Output
Write a markdown table (rule · status · evidence on the label · fix · source · as-of) to the brand graph at `skus/<sku>/label_checks/<date>` and as a task comment. End with a verdict: PASS, FIX REQUIRED or BLOCKED.

## Approval
Releasing artwork to the printer needs board approval. Request text:
"Label for <SKU> v<n> passed checks (<summary>). Approve release to printer <vendor>?"

## Quality checklist
- [ ] Every finding cites a pack rule ID, source URL and as-of date
- [ ] Net quantity, MRP and units are consistent across the front of pack, the back of pack and the listing
- [ ] The disclaimer is included: "Automated check, not legal advice."
