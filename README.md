# MogulOS

**You be the mogul. We'll run the rest.**

MogulOS is the open-source operating system a consumer brand runs on. Each department of your brand is a team of AI agents: strategy, product, sourcing, regulatory, brand, commerce, growth, customer experience, fulfilment, finance and data. You sit on the board and approve decisions. The agents do the work.

- 🏢 **12 teams · 34 agents · 100+ skills**, built as a [Paperclip](https://github.com/paperclipai/paperclip) company
- 🌍 **Any product, any country.** A universal core plus country × category **packs**. First pack: 🇮🇳 Food & Supplements
- 🔌 Connects to Shopify, Razorpay, Google Ads, Meta Ads and Shiprocket through MCP
- ✅ **Founder approves anything irreversible**: spend, publishing, signing, filing
- 🧾 Compliance findings are **cited**, with sources and dates
- 🆓 MIT licensed. Hosted plans if you want it to just work

## Quickstart (self-host)
```bash
npx paperclipai onboard --yes            # starts Paperclip at http://127.0.0.1:3100 (run as a non-root user)
git clone https://github.com/<you>/mogulos && cd mogulos
npx paperclipai company import ./company --target new --yes
```
Open the dashboard, set your brand variables, and give the Brand CEO its first task: *"Create our brand kit for <your product idea>"*.

## What's inside
| Folder | What |
|---|---|
| `company/` | The MogulOS Brand company: teams, agents, skills, packs |
| `mcp/` | compliance-engine, brand-graph, supplier-graph MCP servers |
| `web/` | Front door: free brand kit, signup, approvals inbox |
| `deploy/` | Docker Compose |
| `docs/` | PRD, architecture, specs, build plan |

## Contribute
- **Add a pack** for your country and category (`/new-pack`, see docs/PACKS_SPEC.md). Every rule needs a cited source.
- **Improve a skill** with real operator experience. Numbers beat adjectives.
- **Add a supplier** to the seed directory (verified suppliers only).

## Licence
Code: MIT. Playbook content: CC BY-SA 4.0. Third-party tools keep their own licences (docs/LICENSING.md).

*Not legal, tax or regulatory advice. Agents prepare the work; humans decide.*

---
Built in Bangalore by [Varun S Rao](#), from running a real supplements brand end to end.
