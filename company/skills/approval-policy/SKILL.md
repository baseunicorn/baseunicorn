---
name: Approval policy
slug: approval-policy
description: Decide whether an action needs board approval and write the approval request with the numbers, risk and alternatives.
status: draft
packs:
  - global-packaged-goods
tools: []
approval: this skill defines approvals; it never self-approves
source: original
---

# Approval policy

## Steps
1. Classify the action: spend money, message a third party, publish content/prices, sign/file, refund/discount above threshold → approval required.
2. Check the brand's approval_threshold in brand-graph; small reversible actions below it may proceed if the founder set that policy.
3. Write the request: what, why, cost, expected impact, risk, reversible?, alternative, deadline.
4. Call the tool; the engine parks it as an approval for the founder and waits. Record the decision with record_decision.

## Decision rules
- When unsure whether it's irreversible, treat it as irreversible.
- Never split one action into small ones to stay under the threshold.

## Output
Approval request (in the founder's approvals inbox) + decision log entry.

## Approval
Required: this skill defines approvals; it never self-approves. Write the request with what, why, cost, expected impact and the alternative, then wait for the board.

## Quality checklist
- [ ] Every external fact has a source and date
- [ ] Numbers add up (show the working)
- [ ] Nothing irreversible done without approval

_Used by: brand-ceo_
