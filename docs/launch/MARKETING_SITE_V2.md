# Marketing site v2: the design

Status: **for Varun's OK** · 4 Dec 2026 · mockup: [`docs/launch/mockup/home.html`](mockup/home.html)

## The idea
A founder doesn't want a control plane. They want their evenings back.

So the site doesn't explain a product. It shows one founder's night and the morning after.
- **Night:** six tabs, four exports, one spreadsheet that never adds up.
- **Morning:** one screen, three decisions, three taps, each one confirmed in the tool it touched.

Everything else is cut or moved off the home page.

## What we say no to
- No feature grids, icon rows, "how it works in 3 steps" or comparison tables. They make every SaaS site look the same.
- No status chips sprinkled everywhere. Honesty appears **once**, big, where it hits hardest: one number that admits it's an estimate.
- No industry statistics on the home page. Founders believe their own night, not a vendor's blog figure. The cited stats live on the Leak check, where they're useful.
- No word "agent" and no AI vocabulary on the home page. The product is the outcome.
- No second button competing in the hero. One action: **Get early access**. One quiet text link: "See what you're leaking".
- Only one thing moves on the page: what the founder clicks.

## The home page: five moments
1. **Hero (emerald).**
   - The tool names come first, as a list the founder recognises: *Shopify. Shiprocket. Razorpay. Zoho. Meta.*
   - Then the payoff, big: **Finally, one business.**
   - Then one line: "BaseUnicorn does the work between your tools. You just say yes."
   - On the right, the real product (a phone with the morning screen), not a diagram.
2. **11:47 pm.**
   - **You are the integration layer.**
   - A row of overlapping browser tabs with titles every founder knows (Shiprocket NDR, Razorpay settlements, `COD_remittance_final_v3.xlsx`).
   - One line of caption. No stats.
3. **8:00 am.**
   - **One screen. Three decisions.**
   - The only interactive moment: tap Approve, and each item walks through *Approved → Sent → Verified in Shiprocket ✓*.
   - The reorder ends at "Awaiting supplier confirmation", because that's the truth.
   - Labelled "Demo brand. Sample numbers."
4. **When we're not sure, we say so.**
   - One huge number, ₹38,200, with ≈ beside it.
   - "Estimated: packaging cost for 2 SKUs is missing. Add it and this turns ✓."
   - This is the whole trust story in one picture.
5. **Close (emerald).**
   - **Your tools stay. The busywork goes.**
   - One button.
   - Under it, three quiet links: Starting a brand? Free tools · Run it yourself · Pricing.

## The other pages, the same way
- **/workflows:** the 12 jobs as a plain list. Each opens to the same Approve → Verified walk-through, using that job's real steps from `core/workflow-catalog.ts`. Each job's label (Early access / Building) is worked out from `core/integrations.ts`, never typed by hand.
- **/leak-check:** five numbers in, one rupee figure out. The maths is plain fixed formulas, not AI, with each source cited. Courier overcharges show as *unknown until connected*. This is where the industry stats live.
- **/pricing:** two choices: Cloud or run it yourself. Same prices. Plans named by what they do, not by "teams". Desktop is removed.
- **/start, /tools, /audit, /oss:** same calm template. Idea-stage tools move under "Starting a brand?".
- **/trust:** one page, four short paragraphs, only what's true in code today.

## The visual system: same brand, more restraint
| | Rule |
|---|---|
| Colour | Emerald for the hero, the close, and the colour of "yes / verified". Everything else is ink on white. |
| Type | Display (Geist Mono) much bigger: 88 px desktop / 44 px phone, with tight lines. Body (Manrope) 18 px. One display size and one body size per section. |
| Space | 160 px between sections on desktop, 96 px on phone. Content gets room, so it needs fewer words. |
| Pixels | The pixel field stays in the hero and close only, quieter. No pixel bands between every section. |
| Contrast | Small text on emerald is at least white 90%, and grey text on white at least ink 60%. Several current labels fail this; I measured them. |
| Motion | Nothing animates on its own. Approve plays a 1-second step walk-through. Reduced-motion users see the end state. |
| Words | Headlines 6 words or fewer. One sentence under each. A test fails the build on "Connected", "AI departments", "seamless" or "desktop app" on public pages. |

New pieces for the design kit (four, not eleven):
- `Phone`: the square-cornered device frame.
- `Approval`: a row whose button walks through to Verified.
- `Estimate`: a big number with ≈ and the reason underneath.
- `TabsScene`: the night-time tabs.

## Underneath (the rules that keep it honest)
- Workflow labels come from `core/integrations.ts`. On day one only the Morning brief can say Early access; the other 11 say "Building with first brands".
- Every demo number sits inside a visible "Demo brand. Sample numbers." label.
- Leak-check maths lives in `packages/core`, uses paise (integer minor units) and has unit tests. Each new page and the early-access questions get a `docs/DECISIONS.md` row before any code.

## Build order (one commit each, CI green)
1. Design kit, plus a hidden `/design` page to check the four new pieces.
2. Home page.
3. Header, footer, page titles, share image, and removing desktop mentions.
4. /workflows.
5. /leak-check.
6. /start and the early-access form.
7. /pricing, /trust, /oss.
8. Phone and desktop check, keyboard check, Lighthouse score ≥ 90, screenshots in the PR.

## Needs your OK
1. This direction: five moments, one action.
2. Leak check as the second door.
3. Early-access form asks three one-tap questions (orders a month, which tools you use, COD share). Small addition to the database.
4. Same prices; plans named by what they do.
