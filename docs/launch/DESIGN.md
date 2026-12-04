# BaseUnicorn site: design rulebook

Direction chosen by Varun on 5 Dec 2026: **Ramp + Attio + Plain.** Values below were measured from those sites in the browser, then made ours. Every public page follows this file; when in doubt, leave it out.

## What we take from each
- **Ramp:** the promise up front, a grey second sentence after every headline, the email box as the main action, a logo strip of the tools we work with.
- **Attio:** real product UI as the hero and the proof. White cards, 12 px corners, barely-there layered shadows. Product details at 13 px. Motion only inside the product.
- **Plain:** a green-tinted ink and one green accent on pure white. AI and a human working in one thread (drafted → you approved → confirmed).

## Tokens
| Token | Value | Use |
|---|---|---|
| `fg` | `#17201B` | All headlines and body text (green-tinted ink, like Plain) |
| `fg-2` | `#5B6661` | Second sentences, descriptions, labels |
| `hair` | `#E7EAE8` | Every border and divider (1 px) |
| `canvas` | `#F6F8F7` | Alternate section background, app sidebars |
| `brand` | `#00774B` | Primary button, links, "done ✓", the highlighted part of a number |
| `brand-soft` | `#E6F4EE` | Selected states, success backgrounds |
| `amber` / `amber-soft` | `#A86B00` / `#FDF3DC` | Estimates only |
| `rose` / `rose-soft` | `#C62828` / `#FDE7E7` | Leaks and errors only |
| Card shadow | `0 0 0 1px rgb(0 22 62 / .04), 0 4px 12px -1px rgb(0 22 62 / .05), 0 16px 40px -12px rgb(0 22 62 / .08)` | Product cards (Attio's layering) |
| Radius | buttons 10 px, inputs 10 px, cards 14 px, app window 16 px | Nothing fully square, nothing pill-shaped except tags |

## Type
- **Inter** (OFL, optical-size axis). Headlines use the display cut (`opsz` 32), weight 600, tracking −0.025em. Body uses weight 400–500, tracking −0.01em.
- Scale: hero 64/68 (phone 40), section 44/48 (phone 32), card title 20, body 18 (phone 16), product UI 13–14, labels 12 in Geist Mono for numbers and times only.
- **Two-tone headlines, never italics:** `Five tools that never talk.` in `fg`, then ` Now they work as one.` in `fg-2`.
- No gradient text, no glow, no grain, no serif.

## Layout
- 1200 px content width, 24 px gutters (16 px on phone), 12 columns, 8 px spacing.
- Sections 120 px apart on desktop, 80 px on phone. White by default, `canvas` for every other band.
- One idea per section: a headline, at most one line of grey text, then the product.

## Product UI (the proof)
- Reconstructed BaseUnicorn screens in an app window: a sidebar (Today, Approvals, Orders, Money, Stock), 13–14 px text, hairlines, real-looking numbers labelled **Demo brand**.
- Every button in a product mock does something: approve walks to "Confirmed in Shiprocket ✓", tabs switch, rows open.
- Numbers show their status: ✓ verified (brand), ≈ estimated (amber).

## Motion
- Only inside product UI: rows arriving, counts settling, a toast sliding in when something is confirmed, the tool map's threads.
- 200–400 ms, ease-out. Nothing loops faster than every 2.5 s. Reduced motion shows the end state.

## Words
- Plain founder language. No AWB numbers, settlement IDs, step names, "agents", "integration", "orchestration" or framework words on the home page.
- Buttons are verbs: "Get early access", "Check my leaks", "Approve".
