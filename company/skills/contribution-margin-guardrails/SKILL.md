---
name: Contribution margguardrails
slug: contribution-margin-guardrails
description: Set and enforce margin guardrails on ads, discounts and channels.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: changing guardrails needs approval
source: original
---

# Contribution margguardrails

## Steps
1. Define floors: CM2 per channel, max discount, break-even ROAS.
2. Monitor daily; pause what breaches.

## Decision rules
- Breach for 3 days → pause and notify.

## Output
Guardrail config + alerts.

## Approval
Required: changing guardrails needs approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: growth-lead_
