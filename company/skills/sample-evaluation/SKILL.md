---
name: Sample evaluation
slug: sample-evaluation
description: Run a structured, blind evaluation of manufacturer samples against the brief so the CM decision is made on evidence, not on the nicest sales rep.
status: ready
packs:
  - global-packaged-goods
tools:
  - record_decision
approval: required before choosing a manufacturer or paying any sample/development fee
source: original
reviewed_by: pending — Varun to confirm thresholds
---

# Sample evaluation

## When to use
- Samples arrive from 2+ manufacturers after quote-comparison
- A reformulation or flavour change
- A second-source qualification

## Inputs
- Product brief and spec (product-brief, spec-and-bom)
- Samples with the supplier's spec sheet and any COA
- An evaluation panel: 5–8 people from the target customer profile, not just the team

## Steps
1. Code the samples (A, B, C) so the panel doesn't know who made which.
2. Score each sample 1–5 on: taste/feel/fit (category-specific), mixability or texture, smell, appearance, packaging fit, and 'would buy again'.
3. Run lab checks for the claims that matter (protein %, SPF, active assay) on the top 2 samples — budget ₹5,000–₹15,000 per test in India.
4. Compare against the brief: does it meet every must-have? List gaps.
5. Combine: 50% panel score, 30% spec/lab conformance, 20% commercial (price, MOQ, lead time from quote-comparison).
6. Write the recommendation with the runner-up as backup.

## Decision rules (starting points — tune weekly)
- Any must-have from the brief missed → the sample is out, whatever its score.
- Panel 'would buy again' below 3.5/5 average → do not launch on this sample; iterate.
- If lab results differ from the supplier's spec sheet by more than 10% on a claimed active → disqualify or retest.
- Ask for a second round only if the gap is specific and fixable in one iteration (flavour, sweetness, viscosity).

## Output
Scorecard table (criterion × sample), lab results, recommendation and backup, saved to brand-graph supplier records (status: sampling → approved/rejected).

## Approval
Request text: "Recommend <CM> sample <code> (score <x>/5, lab conformance <y>). Backup: <CM2>. Approve moving to a pilot batch?"
Never self-approve. Wait for the board's decision, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Blind coding used
- [ ] Panel matches target customer
- [ ] Lab results attached for headline claims
- [ ] Nothing irreversible done without approval

_Used by: qa-specialist_
