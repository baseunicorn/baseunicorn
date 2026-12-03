---
name: "product-photo-brief"
description: "Brief product photography (and any AI-edited imagery) for store, marketplace and ad use, with a shot list that covers every channel's image rules in one shoot."
status: "ready"
reviewed_by: "pending — Varun to confirm thresholds"
packs: [global-packaged-goods]
source: "adapted from coreyhaines31/marketingskills (MIT) — image"
approval: "required before paying a photographer or studio, and before AI-edited images are published"
---

# Product photo brief

## When to use
- New SKU or pack change (artwork version changes = reshoot packshots)
- Listing images converting below store median; marketplace image disapprovals

## Inputs
- Final printed pack (never shoot a mock-up as the real product), label version number
- Channel image specs (store theme, each marketplace's main-image rules, ad placements)
- Brand guidelines; top objections and benefits from `product-listing`

## Steps
1. Build one shot list that covers all channels:

   | # | Shot | Use | Spec |
   |---|---|---|---|
   | 1 | Pack front on pure white | Main image, marketplaces | Product fills ~85% of frame, no text/props |
   | 2 | Pack back (label legible) | Listing image 2 | Ingredients and declarations readable when zoomed |
   | 3 | Product out of pack (powder, capsule, texture) | Listing, ads | Macro, true colour |
   | 4 | Scale shot (in hand / next to common object) | Listing | Shows real size |
   | 5 | In use / lifestyle | Listing, ads, social | Real setting for the target customer |
   | 6 | Infographic base plates | Benefit callouts | Clean space for text |
   | 7 | Bundle/variant group | Value rung, PDP | All variants, consistent light |
   | 8 | 9:16 and 1:1 crops of 3 and 5 | Ads, Stories | Safe areas respected |

2. Specs: shoot at ≥ 2,000 px on the long side, deliver JPG/PNG sRGB + layered originals; consistent lighting across SKUs.
3. Infographics: text only from approved claims; numbers must match the label.
4. AI editing: allowed for background clean-up, colour correction and scene extension. Not allowed to change the product, the label, the quantity, or to create fake results or fake people presented as customers.
5. Check every final image against the pack: colour, label text, net quantity visible where required.

## Decision rules
- Main marketplace image follows that marketplace's rules exactly (white background, no badges) or the listing may be suppressed.
- Images showing a different pack version than what ships are replaced before the new stock ships.
- Lifestyle images reflect the real target customer, not an aspirational stock model.
- Budget guide: one shoot day covers 3–5 SKUs; get 2 quotes.

## Output
- Shot list, reference board, final image set named `<sku>_<shot#>_<ratio>`, with label version noted

## Approval
Request text: "Book <photographer/studio> for <date>, <n> SKUs, cost <x> (2 quotes attached). Approve?"
Never self-approve. Wait for the board, then `brand-graph.record_decision`.

## Quality checklist
- [ ] Shot on final printed pack
- [ ] Label legible on back shot
- [ ] Infographic text from approved claims only
- [ ] No AI changes to product or label

## References
- coreyhaines31/marketingskills `image` skill (MIT) — 2026-12

_Used by: designer_
