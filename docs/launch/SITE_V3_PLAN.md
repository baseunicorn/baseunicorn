# Site v3: the plan

Status: **for Varun's OK** · 5 Dec 2026 · branch `claude/site-v3-motion` (the dark draft is saved there as a commit)

## North star
**Good enough to be written up as a design case study.** Every choice is deliberate and can be explained in one sentence. Nothing is decoration for its own sake, and nothing looks like a template.

## What your feedback means for the design
- **No italics, gradient text or glows.** They read as AI-made. Emphasis comes from weight and colour only.
- **Mostly light.** The page is warm paper and ink, and goes dark only where the story is set at night (11:47 pm and 2:00 am). So darkness carries meaning instead of being a theme.
- **Ours, not Paperclip's.** No hanging light columns, gradient pills, or three-step plus six-tile grids.
- **Plain words.** A founder understands every line on first read.
- **Everything that looks clickable works.** Every interactive piece already built stays.

## The visual system (one page in `/design`, as a case study would show it)
| | Choice | Why |
|---|---|---|
| Paper | Warm off-white `#FAF8F3`, white cards, ink `#0E1411` | Calm, premium, and readable in daylight on a phone |
| Brand colour | Emerald `#00774B` for actions, "done" and highlighted words; mint for live signals | One colour that means "BaseUnicorn did this" |
| Warning colours | Amber for estimates, red for leaks | Only where a number needs attention |
| Type | **Geist** for everything: Sans for headlines (semibold, tight) and body, Mono (already ours) for times, labels and numbers | One family keeps it coherent. Neither the generic Inter look nor a serif |
| Emphasis | An emerald word inside a headline, never italic | "Your back office, **on autopilot**." with that phrase in emerald |
| Signature | The **jaali lattice drawn as fine emerald linework**, like an architect's drawing. It appears in the hero and as a quiet texture behind section labels | Our heritage motif, made precise instead of glowing |
| Shape | 16 px radius for cards and the phone frame, pill buttons, 1 px hairlines | Modern, soft, consistent |
| Grid | 12 columns, 8 px spacing, one idea per section, at most 2 lines of supporting text | Restraint is what makes it look designed |
| Motion | Only motion that tells the story: light travelling to the crown, threads lighting up, approvals walking to "confirmed", leaks crossing out. No grain, no floating blobs | Each moving thing explains something |

## The page: a day in a founder's life (light, with a dark night)
| # | Section | Background | What you see and can do |
|---|---|---|---|
| 1 | **Hero.** "Your back office, on autopilot." | Paper | The jaali drawing, with light travelling from Shopify, Shiprocket, Razorpay, Zoho and Meta to the BaseUnicorn crown. One button: *Join early access*. A quiet link to the free leak check |
| 2 | **The difference.** "Stop being the glue between five tools." | Paper | A before/after ledger: what you do by hand gets crossed out as you scroll |
| 3 | **11:47 pm.** "Five tabs. One broken sheet." | **Night** | The tabbed browser you can click through, with the broken spreadsheet |
| 4 | **2:00 am.** "While you sleep, everything talks." | **Night**, turning to dawn at the bottom | The tool map with work flowing, and the approval card beside it |
| 5 | **8:00 am.** "Three taps, and it's done." | Warm morning paper | The phone and the approval inbox, linked |
| 6 | **11:00 am.** "Money found before lunch." | Paper | The order journey with the Today / With BaseUnicorn switch |
| 7 | **6:00 pm.** "Today's real profit. Honestly." | Paper | The estimate you can complete: ≈ turns to ✓ |
| 8 | **Any time.** "Nothing happens without your yes." | White card on paper | The five-step line: reads → drafts → you approve → acts → checks |
| 9 | **Twelve daily jobs** | Paper | Cards that open a side panel with the real steps and status |
| 10 | **Questions** | Paper | Six plain answers |
| 11 | **Early access** | Emerald card on paper | The three-tap form |

**Day clock:** stays at the side on wide screens. It shows the moon for 3–4 and the sun from 5 on, and clicking a time jumps there.

**Inner pages** (workflows, leak check, pricing, trust, start, tools, audit) get the same paper, type and jaali header, so the whole site reads as one piece.

## Quality bar (what "case-study grade" means in checks)
- Designed at **375 px first**, then 768 and 1440. No sideways scroll, and no text smaller than 14 px on a phone.
- Contrast passes the accessibility standard (AA) everywhere, and every interaction works from the keyboard.
- Reduced-motion users get the finished state of every animation.
- Fast: Lighthouse mobile ≥ 90, and nothing jumps around as the page loads.
- The copy-lint test is extended to fail on italics (`<em>`, `italic`) and hype words on public pages.

## How we get there without another miss
1. **Mockup first.** I build the real hero, the 11:47 pm → 2:00 am transition and the 8:00 am section on a Vercel preview link. You see them on your own phone and laptop before I touch the rest.
2. On your OK, the rest of the home page, then the inner pages.
3. Full checks, then a preview link for the whole site, and production only on your go.

## Needs your OK
1. Have I read "case study" right: the site should be built to that standard? Or did you mean it should *tell* a case study, for example Unbrand's story with real numbers?
2. Geist as the single typeface (headlines and body), with emerald for emphasis and no italics.
3. Night only for 11:47 pm and 2:00 am, everything else light.
