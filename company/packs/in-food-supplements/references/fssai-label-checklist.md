# FSSAI + Legal Metrology label checklist (India, food & supplements)

*Licence: CC BY-SA 4.0. A plain-language summary for operators, not legal advice. Status: unverified — check every line against the primary texts linked below before printing. As of 2 Dec 2026.*

Primary texts:
- FSS (Labelling & Display) Regulations 2020 — FSSAI compendium: https://www.fssai.gov.in/upload/uploadfiles/files/Compendium_Labelling_Display_04_01_2022.pdf (check later amendments: https://www.fssai.gov.in/cms/amendment-fss-labelling-display.php)
- Health supplements / nutraceuticals: https://fssai.gov.in/cms/health-supplements.php
- Legal Metrology (Packaged Commodities) Rules 2011 (state government copy): https://clm.goa.gov.in/uploads/8%28iii%29_0.pdf

## Front of pack (principal display panel)
- [ ] Brand name and the true **name of the food** (not just a fancy name)
- [ ] **Veg (green dot in square) / non-veg (brown triangle in square)** symbol, close to the name
- [ ] **Net quantity** in g / kg / ml / L or number — same figure as the listing
- [ ] For supplements: the words **"HEALTH SUPPLEMENT"** (or the specific category under the Nutra Regulations)

## Back of pack
- [ ] **Ingredients** in descending order by weight; additives by functional class and INS number
- [ ] **Allergen** statement
- [ ] **Nutrition information** per 100 g/ml and per serve (energy, protein, carbohydrate, total & added sugars, fat, saturated & trans fat, sodium); for supplements, actives per serve and % RDA where set
- [ ] **FSSAI logo + 14-digit licence number** of the brand owner; manufacturer's licence if different
- [ ] **Name and full address** of manufacturer / packer / marketer (and importer if imported)
- [ ] **Batch / lot number**
- [ ] **Date of manufacture or packing** and **Use by / Expiry**, grouped together (Best before is optional extra only — Reg. 5(10))
- [ ] **MRP ₹ (incl. of all taxes)** — one MRP only, no "local taxes extra"
- [ ] **Consumer care**: phone and/or email, plus address
- [ ] **Country of origin** for imports
- [ ] For supplements: **recommended usage**, **"NOT FOR MEDICINAL USE"**, "do not exceed the recommended daily usage", plus any category-specific advisories
- [ ] Storage and usage instructions

## Claims hygiene
- No "cures", "treats", "prevents", "clinically proven" without the evidence and a permitted claim category
- Every number on pack ("20 g protein") ties to a COA or nutrition report in the claims ledger
- Influencer content follows ASCI disclosure rules

## Before you print
1. Run `label-check` (compliance-engine `check_label`) on the final artwork fields
2. Fix all blockers; get a consultant to check items marked "unverified"
3. Board approves release to the printer
