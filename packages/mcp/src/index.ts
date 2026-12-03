#!/usr/bin/env -S npx tsx
/**
 * @baseunicorn/mcp — MCP servers exporting BaseUnicorn tools for Claude Code and other agents.
 *   pnpm --filter @baseunicorn/mcp start <compliance|suppliers|brand-graph> [--http]
 * Phase 1 replaces these three with one server that exports the core tool registry.
 */
import { makeServer as brandGraph } from "./servers/brand-graph";
import { makeServer as compliance } from "./servers/compliance";
import { makeServer as suppliers } from "./servers/suppliers";
import { serve } from "./serve";

export const SERVERS = {
  compliance: { make: compliance, port: 7301 },
  suppliers: { make: suppliers, port: 7302 },
  "brand-graph": { make: brandGraph, port: 7303 },
} as const;

const which = process.argv.slice(2).find((a) => !a.startsWith("-")) as keyof typeof SERVERS | undefined;
if (process.env.VITEST === undefined) {
  const s = which && SERVERS[which];
  if (!s) {
    console.error(`Usage: baseunicorn-mcp <${Object.keys(SERVERS).join("|")}> [--http]`);
    process.exit(1);
  }
  serve(s.make, { name: which, defaultPort: s.port });
}
