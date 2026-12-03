---
name: Fssai licensing (India)
slug: in-fssai-licensing
description: Work out which FSSAI registration or licence a food or supplement brand needs in India and assemble the FoSCoS application pack for a human to file.
status: ready
packs:
  - in-food-supplements
tools:
  - record_decision
approval: filing is always done by a human; agent prepares documents only
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Fssai licensing (India)

## When to use
- Before the first product is manufactured or sold
- Turnover crosses a tier, a new state or an import begins
- Annual renewal / annual return windows

## Inputs
- Business model: brand owner with a CM (marketer), own manufacturing, importer, e-commerce seller
- Turnover estimate and states of operation
- Entity documents, address proof, CM's licence copy

## Steps
1. Determine the tier from IN-FSSAI-LIC-001 (compliance-engine.required_licences): basic registration, State or Central licence. Note that operating across states, importing or e-commerce FBO activity commonly pushes you to Central — confirm on FoSCoS before applying.
2. List the kinds of business to select on FoSCoS (e.g. 'Trade/Retail — Marketer' or 'Manufacturer'), and the food categories (health supplements map to the Nutra regulations).
3. Check product approval: any non-standardised or novel ingredient needs product approval (IN-FSSAI-NOVEL-001) — budget months, not weeks.
4. Build the document pack: ID and address proof, entity proof (incorporation/partnership deed/GST), premises proof, list of food categories, CM licence and agreement, food safety management plan if required, NOC where applicable.
5. Prepare the label to show the brand owner's licence number (and the manufacturer's) — run label-check.
6. Add renewal and annual-return dates to compliance-calendar.

## Decision rules (starting points — tune weekly)
- Never sell or list before the licence/registration number is issued — marketplaces ask for it at listing.
- If the CM's licence doesn't cover the product category, the CM can't make it for you — stop.
- Every rule used is from the pack with source and as_of; unverified rules are presented as 'confirm with consultant'.

## Output
A licence decision note (tier, why, sources), a document checklist with status, and the draft application summary for a human to file on FoSCoS.

## Approval
Request text: "Apply for FSSAI <tier> licence as <kind of business> for <categories>. Fee <₹> per year (confirm on FoSCoS). Approve filing by <person>?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Tier decision cites IN-FSSAI-LIC-001 and as_of
- [ ] CM licence verified on FoSCoS
- [ ] Calendar entries created
- [ ] Nothing irreversible done without approval

## References
- FoSCoS — https://foscos.fssai.gov.in
- FSSAI health supplements — https://fssai.gov.in/cms/health-supplements.php

_Used by: compliance-officer_
