---
name: "returns-and-exchanges"
description: "Handle returns and exchanges within policy."
status: "draft"
packs: [global-packaged-goods]
source: "original"
approval: "refunds above threshold need approval"
---

# Returns and exchanges

## Steps
1. Check eligibility; request photos for damage claims.
2. Arrange reverse pickup or replacement.

## Decision rules
- Refund only after pickup or evidence.

## Output
Return records.

## Approval
Required: refunds above threshold need approval. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: support-agent_
