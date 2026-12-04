---
name: Licence pack builder
slug: licence-pack-builder
description: Assemble the document pack for any licence or registration for a human to file.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: filing is done by a human
source: original
---

# Licence pack builder

## Steps
1. Use compliance-engine.required_licences.
2. Build the checklist of documents with status.
3. Prepare drafts and a filing summary.

## Decision rules
- Each requirement shows its source and as-of date.

## Output
Licence pack folder + checklist.

## Approval
Required: filing is done by a human. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: compliance-officer_
