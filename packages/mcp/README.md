# @baseunicorn/mcp

One MCP server that exports BaseUnicorn's core tools (compliance, suppliers, brand graph) to Claude Code and other agents.

```bash
pnpm mcp                          # stdio, reference tools only (packs, label/claims checks, supplier search, GSTIN)
pnpm mcp -- --brand <brandId>     # + brand-scoped tools (SKUs, suppliers, RFQ drafts, claims, KPIs); needs DATABASE_URL
pnpm mcp -- --http                # Streamable HTTP on PORT (default 7300), POST /mcp
```

It never exports irreversible tools or task-bound work tools (`create_task`, `ask_founder`, …): founder approval is enforced by the engine, so actions with real-world effect only run inside an engine run.
