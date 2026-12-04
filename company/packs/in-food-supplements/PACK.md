---
name: in-food-supplements
slug: in-food-supplements
description: India pack for food and health supplements / nutraceuticals. FSSAI licensing and labelling, Legal Metrology, EPR, trademarks, GST basics, COD/RTO, quick commerce.
country: IN
category:
  - food
  - supplements
version: 0.3.0
as_of: '2026-12-04'
maintainer: Varun S Rao
skills:
  - coa-check
  - find-contract-manufacturer
  - in-cod-to-prepaid
  - in-fssai-licensing
  - in-gst-compliance
  - in-legal-metrology-label
  - in-ndr-rto-recovery
  - in-quick-commerce-onboarding
  - in-quick-commerce-po-recon
  - label-check
  - packaging-sourcing
events: []
---
**Status: 17 rules verified against primary text, human sign-off pending.**

Verified on 3 Dec 2026 (by Claude, line by line, with the regulation number in each rule's `citation:`):
- FSS (Labelling and Display) Regulations, 2020 — FSSAI compendium Version VIII (09.09.2025): IN-FSSAI-LBL-001 to 008.
- FSS (Health Supplements, Nutraceuticals, FSDU, FSMP, Prebiotic and Probiotic Food) Regulations, 2022 — FSSAI-published Annexure 1 to the direction of 30.03.2022: IN-FSSAI-NUTRA-001, NUTRA-002, NOVEL-001.

Verified on 4 Dec 2026 (by Claude, line by line):
- FSS (Advertising and Claims) Regulations, 2018 — FSSAI compendium Version IV (14.12.2022, includes the amendments of 9 Oct 2020, 30 Aug 2022 and 13 Dec 2022), with the 2022 Nutra Regulations Reg. 5(13): the claims rules IN-FSSAI-CLM-001 to 006 (`rules/claims.yaml`). These scan listing and label text for claim wording (disease, immunity, weight loss/fat burning, doctor-recommended, "clinically proven", "100% natural"/"pure"/"home-made"). A match is a finding to review, not a verdict; a clean scan does not mean the copy is compliant.

Before launch, Varun or a regulatory consultant must re-read these 17 against the sources and change `verified_by` to their name.

Known gaps:
- The Advertising and Claims compendium checked is Version IV (14.12.2022). Later amendments, if any, are not checked here.
- FSSAI says its compendiums are not legal documents; the Gazette notifications prevail. The L&D compendium v VIII includes amendments up to 8 Aug 2025; FSSAI lists a 5th amendment dated 24 Mar 2026 that is not yet checked here.
- Whether the 2022 Nutra Regulations were later re-notified in the Gazette with changes has not been checked.
- Legal Metrology, GST, EPR, trademark, ASCI and licence-tier rules remain `unverified` (the Department of Consumer Affairs site was unreachable and the only reachable copy predates the 2017 and 2022 amendments). They never block; users see "check with an expert".
