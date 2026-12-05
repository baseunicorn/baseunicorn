# Design system (site v4)

## Colour
| Token | Value | Use |
|---|---|---|
| `forest` | `#0D2A22` | Signature colour field (hero, command centre, page headers, close) |
| `forest-2` | `#133A2F` | Panels on the field |
| `forest-line` | `rgb(255 255 255 / .08)` | Grid and hairlines on the field |
| `signal` | `#3DDC97` | Live, done, primary button on the field |
| `fg` / `fg-2` | `#17201B` / `#5B6661` | Text on white |
| `brand` | `#00774B` | Primary button and links on white |
| Team colours | Inventory `#E8A93B`, Support `#5AAEE8`, Fulfilment `#EE7A5B`, Finance `#3DDC97`, Growth `#A993F0`, Commerce `#D9C27A` | Lane markers, dots, small fills only, never large areas |

## Type
- Display: **Bricolage Grotesque** (OFL, next/font), weight 600–700, tracking −0.03em. Characterful but plain sans; no serif, no italics.
- Body: Inter. Labels and numbers: Geist Mono 12–13 px.
- Scale: hero 56/88 (phone 44), section 40/60 (phone 34), panel title 20, body 17, product UI 13.

## Layout
1224 px content, 12 columns. Coloured field sections alternate with white reading sections. Every product panel carries a figure label: `FIG 0n · Name · Demo brand`.

## Components
Console (field), product cards (white, 14 px radius, layered shadow), lane chip (team colour dot + mono label), status tag (rounded), buttons: `btn-signal` on field, `btn-primary` on white, ghost on field.

## Motion
Only inside product UI. Cards travel lanes every 2.6 s, 300 ms ease-out. Pauses on hover and when off-screen. Reduced motion: final state, no travel.
