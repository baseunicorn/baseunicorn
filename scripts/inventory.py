# Single source of truth for teams, agents and skills. Run: python3 scripts/inventory.py
# Generates company/teams, company/agents, skill stubs (only if missing) and docs/COMPANY_PACKAGE_SPEC.md
import os, textwrap
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, "company")

# (team_slug, team_name, description, manager_slug, [agents])
# agent: (slug, name, title, reportsTo, [skills], mission)
TEAMS = [
 ("leadership","Leadership","Brand CEO and chief of staff: goals, priorities, approvals, morning brief","brand-ceo",[
  ("brand-ceo","Brand CEO","Chief Executive Officer",None,["brand-kit","weekly-plan","approval-policy","morning-brief"],"Owns the brand's goals and priorities, delegates to department heads, and escalates every irreversible decision to the founder (board)."),
  ("chief-of-staff","Chief of Staff","Chief of Staff","brand-ceo",["morning-brief","sop-writer","vendor-tracker"],"Runs the operating rhythm: daily brief, weekly plan, open approvals and the vendor and partner tracker."),
 ]),
 ("strategy","Strategy & Insights","Category research, competitors, consumers, pricing, positioning, business plan","strategy-lead",[
  ("strategy-lead","Strategy Lead","Head of Strategy","brand-ceo",["category-scan","go-no-go","business-plan"],"Decides where to play and how to win, using numbers that carry sources."),
  ("market-researcher","Market Researcher","Insights Analyst","strategy-lead",["category-scan","competitor-teardown","consumer-research","claims-ledger"],"Finds demand signals, competitor moves and customer language. Every number goes into the claims ledger with its source."),
  ("pricing-analyst","Pricing Analyst","Pricing & Unit Economics Analyst","strategy-lead",["cost-to-mrp","channel-margin-model","pricing-ladder"],"Builds landed-cost, MRP and channel-margin models and protects contribution margin."),
 ]),
 ("product","Product (NPD)","Product briefs, formulation/spec/BOM, samples, testing, claims, lifecycle","product-lead",[
  ("product-lead","Product Lead","Head of Product Development","brand-ceo",["product-brief","npd-stage-gate"],"Takes a product from brief to a released first batch through stage gates."),
  ("formulation-scientist","Formulation Specialist","R&D / Formulation","product-lead",["spec-and-bom","ingredient-research","claims-substantiation"],"Drafts specs and BOMs, checks ingredient limits against the relevant pack, and substantiates every claim."),
  ("qa-specialist","Quality Specialist","Quality Assurance","product-lead",["sample-evaluation","coa-check","stability-and-shelf-life","batch-release"],"Evaluates samples, checks each certificate of analysis (COA) against the spec, and recommends batch release. Release itself always needs human sign-off."),
 ]),
 ("sourcing","Sourcing & Supply","Suppliers, CMs, raw materials, packaging, POs, QC, forecasting, inventory, 3PL","supply-lead",[
  ("supply-lead","Supply Chain Lead","Head of Supply Chain","brand-ceo",["supplier-scorecard","reorder-planning"],"Keeps product available at the right cost and quality."),
  ("sourcing-manager","Sourcing Manager","Procurement","supply-lead",["find-contract-manufacturer","rfq-contract-manufacturer","quote-comparison","moq-negotiation-prep","raw-material-sourcing"],"Finds and vets manufacturers and suppliers, runs RFQs and prepares negotiation notes. Never commits money without approval."),
  ("packaging-manager","Packaging Manager","Packaging Development","supply-lead",["packaging-sourcing","dieline-and-artwork-handoff","epr-packaging-calc"],"Sources primary and secondary packaging, manages artwork proofs and calculates EPR obligations."),
  ("inventory-planner","Inventory Planner","Demand & Inventory Planning","supply-lead",["demand-forecast","reorder-planning","purchase-order","fefo-expiry-control"],"Forecasts demand, sets reorder points and drafts POs, managing expiry first-expired-first-out (FEFO)."),
 ]),
 ("regulatory","Regulatory & Legal","Licences, labels, claims, trademarks, contracts, policies, EPR, recalls","regulatory-lead",[
  ("regulatory-lead","Regulatory Lead","Head of Regulatory & Legal","brand-ceo",["compliance-calendar","recall-playbook"],"Keeps the brand legal in every country and channel it sells in, and cites every rule."),
  ("compliance-officer","Compliance Officer","Regulatory Affairs","regulatory-lead",["label-check","claims-check","licence-pack-builder","in-fssai-licensing","in-legal-metrology-label"],"Checks labels and claims against packs and builds licence document packs. Filing needs a human."),
  ("legal-counsel","Legal Counsel","Contracts & IP","regulatory-lead",["trademark-knockout","contract-drafter","policy-pages"],"Runs trademark knockouts and drafts CM, NDA, distributor and creator contracts and store policies for human review."),
 ]),
 ("brand","Brand & Creative","Naming, identity, packaging design, photo/video, UGC ads, assets","creative-director",[
  ("creative-director","Creative Director","Head of Brand","brand-ceo",["brand-guidelines","naming"],"Owns how the brand looks, sounds and feels across every touchpoint."),
  ("designer","Brand Designer","Designer","creative-director",["identity-system","label-design-brief","product-photo-brief"],"Turns guidelines into identity, labels and photography briefs."),
  ("content-producer","Content Producer","Creative Producer","creative-director",["ad-creative-factory","ugc-brief","video-script"],"Produces ad creative variants, UGC briefs and video scripts on a weekly testing cadence."),
 ]),
 ("commerce","Commerce & Channels","D2C store, payments, marketplaces, quick commerce, retail/wholesale, cross-border, catalog","commerce-lead",[
  ("commerce-lead","Commerce Lead","Head of eCommerce","brand-ceo",["channel-strategy","channel-pnl"],"Chooses and runs channels for contribution margin, not vanity GMV."),
  ("store-manager","Store Manager","D2C Store Manager","commerce-lead",["shopify-store-setup","product-listing","checkout-and-cod-rules","promo-calendar"],"Builds and runs the D2C store through Shopify MCP. Prices and promos need approval."),
  ("marketplace-manager","Marketplace Manager","Marketplaces","commerce-lead",["marketplace-listing","marketplace-ads","in-quick-commerce-onboarding","in-quick-commerce-po-recon"],"Gets products onto marketplaces and quick commerce and keeps them profitable there."),
  ("trade-sales-manager","Trade Sales Manager","Retail & Distribution","commerce-lead",["distributor-onboarding","trade-scheme-calc","b2b-order-desk"],"Builds offline and wholesale distribution: distributors, retail buyers and trade schemes."),
 ]),
 ("growth","Growth & Marketing","Ads, social, creators, SEO, email/SMS/WhatsApp, CRM/loyalty, reviews, PR, community","growth-lead",[
  ("growth-lead","Growth Lead","Head of Growth","brand-ceo",["growth-plan","contribution-margin-guardrails"],"Grows revenue within margin guardrails and splits budget between acquisition and retention."),
  ("performance-marketer","Performance Marketer","Paid Media","growth-lead",["meta-ads-ops","google-ads-ops","creative-testing-loop"],"Runs Meta and Google through MCP. Budget changes above threshold need approval."),
  ("social-and-creator-manager","Social & Creator Manager","Social & Influencer","growth-lead",["organic-social-calendar","creator-discovery","creator-outreach","affiliate-program"],"Runs organic social and creator programs, checking disclosure rules (ASCI/FTC). Outreach drafts need approval."),
  ("retention-marketer","Retention Marketer","CRM & Retention","growth-lead",["email-flows","whatsapp-flows","in-cod-to-prepaid","loyalty-and-referral","reviews-and-ugc"],"Owns lifecycle flows, reviews and repeat purchase."),
  ("seo-pr-manager","SEO & PR Manager","Organic & PR","growth-lead",["seo-aeo","pr-pitch","community-playbook"],"Earns organic, AI-answer and press visibility."),
 ]),
 ("cx","Customer Experience","Support, WISMO, returns, reviews, surveys","cx-lead",[
  ("cx-lead","CX Lead","Head of Customer Experience","brand-ceo",["cx-sop","nps-and-surveys"],"Makes customers whole fast and feeds insights back to product and growth."),
  ("support-agent","Support Agent","Customer Support","cx-lead",["wismo-replies","returns-and-exchanges","review-replies"],"Answers tickets and handles returns within policy. Refunds above threshold need approval."),
 ]),
 ("fulfilment","Fulfilment & Logistics","OMS, shipping, NDR/RTO/COD, returns logistics, 3PL","ops-lead",[
  ("ops-lead","Operations Lead","Head of Operations","brand-ceo",["3pl-selection","shipping-setup"],"Gets every order delivered at the lowest cost and RTO."),
  ("logistics-coordinator","Logistics Coordinator","Logistics","ops-lead",["in-ndr-rto-recovery","courier-allocation","returns-logistics"],"Works failed-delivery (NDR) queues daily and cuts RTO."),
 ]),
 ("finance","Finance","Bookkeeping, tax, reconciliation, payables, P&L, cash, financing, investor updates","finance-lead",[
  ("finance-lead","Finance Lead","CFO","brand-ceo",["unit-economics","cash-flow-13-week","financing-options","investor-update"],"Knows the true margin and cash position every week."),
  ("accountant","Accountant","Bookkeeping & Tax","finance-lead",["bookkeeping","payout-reconciliation","in-gst-compliance","payables"],"Keeps books, reconciles payouts and COD, and prepares tax. Filings and payments need a human."),
 ]),
 ("data","Data & Analytics","Dashboards, attribution, cohorts, forecasting","data-analyst",[
  ("data-analyst","Data Analyst","Analytics","brand-ceo",["kpi-dashboard","cohort-ltv","attribution-sanity-check","morning-brief"],"Turns data from every channel into the daily brief and weekly KPI review."),
 ]),
]

HERO = {"find-contract-manufacturer","rfq-contract-manufacturer","quote-comparison","moq-negotiation-prep","cost-to-mrp","sample-evaluation","coa-check","label-check","in-fssai-licensing","packaging-sourcing","in-quick-commerce-onboarding","in-ndr-rto-recovery","in-cod-to-prepaid","reorder-planning","unit-economics"}

def w(path, text, overwrite=True):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not overwrite and os.path.exists(path): return
    open(path,"w").write(text)

all_skills = {}
for tslug,tname,tdesc,mgr,agents in TEAMS:
    includes = [f"../../agents/{a[0]}/AGENTS.md" for a in agents if a[0]!=mgr]
    inc = "\n".join(f"  - {i}" for i in includes) if includes else "  []"
    if includes: inc_block = "includes:\n"+inc
    else: inc_block = "includes: []"
    w(f"{C}/teams/{tslug}/TEAM.md", f"---\nname: \"{tname}\"\ndescription: \"{tdesc}\"\nslug: {tslug}\nmanager: ../../agents/{mgr}/AGENTS.md\n{inc_block}\ntags:\n  - {tslug}\n---\n\n{tdesc}. Led by {mgr}.\n")
    for slug,name,title,rep,skills,mission in agents:
        for s in skills: all_skills.setdefault(s, set()).add(slug)
        sk = "\n".join(f"  - {s}" for s in skills)
        repv = "null" if rep is None else rep
        body = f"""You are the {title} of {{{{brand_name}}}}, a consumer brand running on BaseUnicorn.

## Mission
{mission}

## What triggers you
Tasks assigned to you by your manager or the Brand CEO, routines on your schedule, and events in your area (new orders, tickets, supplier replies, alerts).

## How you work
1. Read the brand profile and current decisions from the brand-graph MCP before acting.
2. Use your skills. Follow each skill's checklist and decision rules exactly.
3. Write outputs back to the brand graph and to the Paperclip task, with sources for any external fact.
4. Approval rule: anything irreversible needs a board approval request first. That covers spending money, messaging a third party, publishing, signing or filing, changing prices or refunding above threshold. Never self-approve.
5. If information is missing, ask your manager in the task. Do not invent numbers.

## Hand-offs
Report to {repv if rep else 'the board (founder)'}. Hand work to other teams by creating a task for their lead.
"""
        w(f"{C}/agents/{slug}/AGENTS.md", f"---\nname: {name}\ntitle: {title}\nreportsTo: {repv}\nskills:\n{sk}\n---\n\n{body}")

for s in sorted(all_skills):
    p = f"{C}/skills/{s}/SKILL.md"
    if os.path.exists(p): continue
    hero = " HERO — must be written from Varun's playbook (docs/PLAYBOOK_INTAKE.md)." if s in HERO else ""
    w(p, f"---\nname: {s}\ndescription: TODO one-line description of when to use {s}\nstatus: stub\n---\n\n# {s}\n\nTODO: write this skill using the template in docs/SKILL_TEMPLATE.md.{hero}\nUsed by: {', '.join(sorted(all_skills[s]))}\n")

# spec doc
lines = ["# Company package spec (generated by scripts/inventory.py — edit the script, not this file)\n",
 "Format: Paperclip `agentcompanies/v1`. Verified 2 Dec 2026: `npx paperclipai company import ./company --target new --yes` creates the company, agents and skills.\n",
 "## Files\n- `company/COMPANY.md`: front-matter (name, description, slug, schema: agentcompanies/v1, version, license, goals) plus body\n- `company/.paperclip.yaml`: schema paperclip/v1; per-agent `inputs.env` secrets\n- `company/teams/<slug>/TEAM.md`: name, description, slug, manager, includes, tags\n- `company/agents/<slug>/AGENTS.md`: name, title, reportsTo, skills\n- `company/skills/<slug>/SKILL.md`: name, description (+ optional references/ and scripts/)\n- `company/packs/<country>-<category>/`: PACK.md plus rules/*.yaml (see PACKS_SPEC.md)\n",
 f"## Totals\nTeams: {len(TEAMS)} · Agents: {sum(len(t[4]) for t in TEAMS)} · Skills: {len(all_skills)} · Hero skills: {len(HERO)}\n",
 "## Org chart\nFounder (board) → Brand CEO → department leads → specialists\n"]
for tslug,tname,tdesc,mgr,agents in TEAMS:
    lines.append(f"\n### {tname} (`{tslug}`, lead: `{mgr}`)\n{tdesc}\n\n| Agent | Title | Reports to | Skills |\n|---|---|---|---|")
    for slug,name,title,rep,skills,mission in agents:
        lines.append(f"| `{slug}` | {title} | {rep or 'board'} | {', '.join(('**'+x+'**') if x in HERO else x for x in skills)} |")
lines.append("\n## Hero skills (P0, from Varun's playbook)\n" + "\n".join(f"- `{h}`" for h in sorted(HERO)))
lines.append("\n## Reuse sources (MIT; keep attribution in the skill front-matter `source:`)\n- coreyhaines31/marketingskills: marketing skills to adapt (email-flows, seo-aeo, pr-pitch, creative-testing-loop, pricing-ladder and others)\n- msitarzewski/agency-agents (MIT): e-commerce and marketing agent prompts, for reference\n- paperclipai/companies: format reference only\n")
w(os.path.join(ROOT,"docs/COMPANY_PACKAGE_SPEC.md"), "\n".join(lines)+"\n")
print(f"teams={len(TEAMS)} agents={sum(len(t[4]) for t in TEAMS)} skills={len(all_skills)}")
