# Web app spec (web/)

Stack: Next.js (App Router) · TypeScript · Tailwind · Prisma (**`db push` only**) · Zod · BullMQ + Redis for kit generation jobs · Auth.js (email magic link and Google) · Anthropic SDK (Haiku for extraction, Sonnet for reasoning).

## Routes
| Route | Purpose |
|---|---|
| `/` | Landing: headline "You be the mogul. We'll run the rest.", two entry-path CTAs, demo video, how it works (Shape → Make → Launch → Run), open-source badge with GitHub stars, pricing teaser |
| `/start` | Step 1: choose "I have an idea" or "I have a brand" |
| `/start/idea` | Form: product idea (one line plus optional details), country, category (15 verticals), target price, budget |
| `/start/brand` | Form: Shopify/Amazon URL or label photo upload, country, category |
| `/kit/[id]` | Brand kit page (streams sections as they generate). Share link. Download as MD or PDF. CTA "Hire your company" |
| `/signup`, `/login` | Auth. The kit is created anonymously and claimed on signup |
| `/app` | My brands: list of kits and companies, status, open approvals |
| `/app/brand/[id]` | Brand overview: kit, Paperclip company link, approvals inbox (mirrors Paperclip), morning brief |
| `/pricing` | 4 plans with INR and USD toggle. v0.1 has a waitlist checkout only |
| `/oss` | Self-host instructions, GitHub link, contribute a pack |

## Brand kit sections (each a job step, streamed)
1. Product summary and target customer (Sonnet)
2. 3 name options. Each comes with a trademark knockout search link (country registry), a domain check and a social handle check. API checks run where they're available; otherwise the user gets links.
3. Positioning plus a one-line pitch
4. Spec/BOM draft (idea path) or extracted product facts (brand path, Haiku)
5. Cost-to-MRP model: COGS assumptions, landed cost, channel fees, contribution margin per channel (the table is editable)
6. Compliance checklist: `compliance-engine.required_licences` plus `check_label` if a label exists. Cited.
7. Supplier shortlist: `supplier-graph.search_suppliers` for CM, lab and packaging
8. Channel plan: D2C, marketplaces, quick commerce, retail, with a recommendation and rationale
9. 30-day launch plan: tasks mapped to BaseUnicorn teams
10. Audit (brand path only): listing quality, label issues, pricing and margin, RTO risk, growth gaps

Target: under 90 s end to end, under ₹15 in model cost per kit.

## Prisma schema (starting point)
```prisma
model User { id String @id @default(cuid()) email String @unique name String? createdAt DateTime @default(now()) kits Kit[] brands Brand[] plan String @default("free") }
model Kit  { id String @id @default(cuid()) userId String? user User? @relation(fields:[userId], references:[id]) path String /* idea|brand */ country String category String input Json sections Json status String @default("queued") shareSlug String @unique createdAt DateTime @default(now()) brand Brand? }
model Brand { id String @id @default(cuid()) userId String user User @relation(fields:[userId], references:[id]) kitId String? @unique kit Kit? @relation(fields:[kitId], references:[id]) name String country String category String currency String paperclipCompanyId String? status String @default("shaping") createdAt DateTime @default(now()) approvals Approval[] }
model Approval { id String @id @default(cuid()) brandId String brand Brand @relation(fields:[brandId], references:[id]) paperclipRef String? title String detail Json status String @default("pending") decidedAt DateTime? }
model Waitlist { id String @id @default(cuid()) email String plan String currency String createdAt DateTime @default(now()) }
```
Write the shared Zod schemas in `web/lib/schemas.ts` (KitInput, KitSection, LabelJson) and reuse them in the MCP servers through `mcp/shared`.

## Paperclip integration
- Env: `PAPERCLIP_API_BASE`, `PAPERCLIP_API_KEY`
- "Hire your company":
  1. Call the import endpoint (or run the CLI in a worker): `paperclipai company import <repo>/company --target new --new-company-name "<brand>" --yes --api-base $PAPERCLIP_API_BASE`.
  2. Store the returned company ID.
  3. Create the kickoff task for `brand-ceo`.
- Approvals inbox: poll the Paperclip approvals API every 30 s (webhooks later).

## Analytics
Track these events: `kit_started`, `kit_completed`, `signup`, `hire_company`, `approval_decided`, `pricing_view`, `waitlist_join`. Use PostHog cloud for v0.1.

## Design
Clean, confident and friendly. One accent colour. Big type. Each kit section is a card. Mobile-first, because the audience is mostly on phones.
