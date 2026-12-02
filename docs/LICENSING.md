# Licensing rules (verified against each repo's LICENSE file, 2 Dec 2026)

## Ours
- Code, package, skills and MCP servers: **MIT**
- Playbook and guide prose (`docs/playbook/`, pack references): **CC BY-SA 4.0**

## Third-party
| Project | Licence | How we may use it |
|---|---|---|
| paperclipai/paperclip | MIT | Runtime dependency. May be forked or embedded |
| paperclipai/companies, msitarzewski/agency-agents, coreyhaines31/marketingskills | MIT | Adapt content. Keep attribution in the `source:` front-matter |
| medusajs/medusa, calcom/cal.com, inventree/InvenTree, razorpay/razorpay-mcp-server, anthropics/claude-agent-sdk-python | MIT | Embed or fork |
| saleor/saleor | BSD-3 | Embed or fork |
| googleads/google-ads-mcp | Apache-2.0 | Embed or fork. Keep NOTICE |
| penpot/penpot | MPL-2.0 | Use as a service. Modified MPL files stay MPL |
| twentyhq/twenty, gitroomhq/postiz-app, knadh/listmonk, plausible/analytics, documenso/documenso, makeplane/plane, getlago/lago, openfoodfacts-server, metabase (AGPL parts) | AGPL-3.0 | **Separate service only, unmodified (or publish modifications). No code copied into our repo** |
| frappe/erpnext, resilient-tech/india-compliance, Comfy-Org/ComfyUI, mautic | GPL-3.0 | Separate service only. No code copied |
| chatwoot, posthog, formbricks, activepieces | Split (open core + enterprise directories) | Use the community parts. Never touch `ee/` directories |
| invoiceninja (Elastic-2.0), akaunting (BSL), n8n (Sustainable Use), pipeboard meta-ads-mcp (BSL), remotion (company licence) | Restrictive | **Do not include** in the hosted product |

When in doubt, integrate over an API and don't copy code.

## Fonts
- Geist Mono (Vercel) and Manrope (The Manrope Project Authors) are bundled in `web/app/fonts/` under the SIL Open Font License 1.1; licence texts sit next to the font files.
