---
name: Wismo replies
slug: wismo-replies
description: Answer 'where is my order' tickets with live tracking and proactive updates.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: none
source: original
---

# Wismo replies

## Steps
1. Fetch tracking from the aggregator; reply with status and ETA.
2. Escalate stuck shipments (> 2 days no scan) to logistics.

## Decision rules
- Never promise a date the courier hasn't given.

## Output
Ticket replies.

## Approval
None needed to prepare the work.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: support-agent_
