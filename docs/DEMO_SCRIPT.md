# v1 demo: screen-recording script

The path from BUILD_PLAN Phase 5: new user → demo brand → hire → morning brief with correct numbers → low stock → reorder proposal and PO approval → approve → the run resumes and completes → everything visible in Runs. About 6 minutes on screen.

## Before you record (once)

1. `.env` in the repo root (never a production database):
   ```
   DATABASE_URL=postgresql://…/baseunicorn_demo
   AUTH_SECRET=<openssl rand -base64 32>
   ENGINE_SECRET_KEY=<openssl rand -base64 32>
   ANTHROPIC_API_KEY=<your key>
   ```
   Copy the same values to `apps/web/.env.local` (Next reads that file).
2. `pnpm install && pnpm db:push`
3. Terminal 1: `pnpm dev` (web on http://localhost:3000)
4. Terminal 2: `pnpm engine` (the agents; keep it visible in a corner, its log shows each job)
5. Browser at 1440 × 900, zoom 100%, one tab.

AI cost of one full recording: roughly $0.30–0.80 (kickoff, morning brief, reorder check, plus the other alerts the demo data raises). Switch agents off on Team if you want only the three on screen.

## Shot list

| # | Do | Say (voice-over) | Check on screen |
|---|---|---|---|
| 1 | Open `/login`, sign in with any email (preview sign-in) | "A founder signs up." | Lands on My brands |
| 2 | New brand: **Vitalo**, India, Supplements → Create | "One brand, India, supplements." | Today shows *Set up your brand* |
| 3 | **Use demo data instead** | "No store yet, so we load 90 days of a real-looking D2C brand: 3,400 orders, 42% COD." | Connections says demo orders loaded |
| 4 | Back to **Today** → **Hire the team** | "Hiring creates the agents my plan includes, their routines, and a kickoff task for the Brand CEO." | Yesterday's tiles fill in; *Latest work* shows the kickoff; a few seconds later the Inventory Planner's **Reorder check for WPI-1KG-CHOC** appears |
| 5 | **Team** tab, scroll the org chart, then **Routines** → *Morning brief* → **Run now** | "Every routine runs on a schedule. I can also run one now." | Opens the task; status goes todo → running → done (30–60 s) |
| 6 | Back to **Today** | "The Chief of Staff's brief, from the numbers the ops engine computed, never estimated." | Brief text quotes the same net revenue, CM2 and ad spend as the tiles above it |
| 7 | **Data** tab, 30 days | "Same numbers in full: CM1, CM2, CM3, RTO by courier and pincode." | P&L table, revenue bars, Xpressbees on top of RTO |
| 8 | **Today** → *Waiting for you* | "Low stock on chocolate whey. The planner proposes 400 units from the supplier, with the cash impact. It can't commit money above my threshold without me." | Approval card: what, why, amount, **Exact payload** |
| 9 | Open **Exact payload**, type a note *"Go, but ask for 18-day delivery"*, **Approve** | "I approve with a note." | Card disappears; badge on Today goes down |
| 10 | **Tasks** → the reorder task | "The run picks up where it stopped." | Status waiting approval → running → done; *Decisions* shows approved with the note; a PO draft exists |
| 11 | **Runs** → newest *Reorder check* run | "Everything the agent did is kept: what it read, what it proposed, my decision, its answer, tokens and cost." | Transcript with `query_inventory`, `draft_po` (approved, with the note), the final reply |
| 12 | **Team** → *Autonomy* | "As trust grows I move actions from ask to notify. Money and legal actions can never go fully silent." | `purchase orders` has no *auto* option |

## If something doesn't move

- Tasks stay *todo*: the engine isn't running (terminal 2) or `ANTHROPIC_API_KEY` is missing.
- No reorder task after hiring: it's created from the low-stock alert within a minute of hiring; check the engine log for `process_event`.
- Brief says the snapshot is missing: reload demo data on Connections (snapshots are written for every day).
- Approval emails: set `AUTH_RESEND_KEY` and `AUTH_EMAIL_FROM`; the digest goes out within ~3 minutes, one email per brand.
