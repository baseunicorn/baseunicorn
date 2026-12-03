/**
 * One MCP server exporting the core tool registry (ARCHITECTURE §4) for Claude Code and other agents.
 * - Never exports irreversible tools or task-bound work tools (no approval gate exists outside the engine).
 * - Brand-scoped tools need a brand: BASEUNICORN_BRAND_ID or `--brand <id>`. Without one, only reference tools are listed.
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { content as defaultContent, type ContentSource } from "@baseunicorn/core/content";
import { db } from "@baseunicorn/core/db";
import { mcpTools, registry, toolSchema, ToolError, type Registry, type ToolCtx } from "@baseunicorn/core/tools";

export type ServerOptions = { brandId?: string; tools?: Registry; content?: ContentSource };

const text = (t: string, isError = false) => ({ content: [{ type: "text" as const, text: t }], ...(isError ? { isError: true } : {}) });

export function makeServer(opts: ServerOptions = {}) {
  const tools = mcpTools(opts.tools ?? registry).filter((t) => opts.brandId || t.brandless);
  const byName = new Map(tools.map((t) => [t.name, t]));
  const server = new Server({ name: "baseunicorn", version: "0.3.0" }, { capabilities: { tools: {} } });

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map((t) => {
      const s = toolSchema(t);
      return { name: s.name, description: s.description, inputSchema: s.input_schema, annotations: { readOnlyHint: t.risk === "read" } };
    }),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const tool = byName.get(req.params.name);
    if (!tool) return text(`Unknown tool "${req.params.name}"${opts.brandId ? "" : " (brand tools need BASEUNICORN_BRAND_ID)"}`, true);
    const parsed = tool.input.safeParse(req.params.arguments ?? {});
    if (!parsed.success) return text(`Invalid input: ${parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ")}`, true);
    let brand: ToolCtx["brand"] = { id: "", name: "", currency: "USD", country: "", category: "" };
    if (opts.brandId) {
      const b = await db().brand.findUnique({ where: { id: opts.brandId } });
      if (!b) return text(`Brand ${opts.brandId} not found`, true);
      brand = { id: b.id, name: b.name, currency: b.currency, country: b.country, category: b.category };
    }
    const ctx: ToolCtx = { brandId: brand.id, brand, content: opts.content ?? defaultContent(), now: new Date() };
    try {
      const out = await tool.run(parsed.data, ctx);
      return text(JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? Number(v) : v), 2));
    } catch (e) {
      return text(e instanceof ToolError ? e.message : `Tool failed: ${e instanceof Error ? e.message : String(e)}`, true);
    }
  });
  return server;
}
