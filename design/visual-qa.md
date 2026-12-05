# Visual QA (5 Dec 2026)

Checked in the in-app browser at 1440, 1280 and 390 px (and 375 px for the earlier inner-page pass).

| Check | Result |
|---|---|
| Sideways scroll at 390 px, 16 pages incl. home, kit, results | None (measured: page width = viewport, no element past the edge outside a scroll box) |
| Hero composition, 1440 / 1280 / 390 | Headline left, line + two buttons right (stacked on phone), console full width below |
| Console moves on its own | Yes, one card per 2.6 s; pauses on hover/focus and when off-screen; reduced motion = still |
| Approve in console | Approve → Working… → Done and logged; "Done today" counter goes up |
| Scenario | Auto-plays to step 6, waits for Approve; quantity +/− changes total; Replay works; phone shows panel first |
| Team switcher, permission switches, org chart | All clickable; job tags link to /workflows#job |
| Integration statuses | Read from core/integrations.ts (Shopify Beta; others Coming soon / Manual handoff) |
| Inner pages | Forest header with the same kicker, two-tone headline and buttons; bodies white |

## Fixed during QA
- Nav crowded "Open source" into the GitHub link at 1440: tighter gaps, shorter GitHub label.
- Console lanes had dead space: shorter lanes; empty lanes say "Nothing right now."
- Demo brand name mismatch (console vs app window): both "Cold Brew Co."
- Phone: the scenario panel sat below seven steps: phone now shows the panel first with the current step above it.
- Earlier pass: /oss commands and tool-result "Next" button overflowed at 375 px.

## Known limits
- Vercel previews are behind Vercel login, so the preview link needs a signed-in Vercel account.
- Screenshots in the PR from a hidden browser pane sometimes catch the hero's fade-in mid-way.
