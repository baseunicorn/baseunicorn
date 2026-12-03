#!/usr/bin/env -S npx tsx
/**
 * @baseunicorn/mcp — `pnpm --filter @baseunicorn/mcp start [--http] [--brand <id>]`
 * stdio by default; Streamable HTTP on PORT (default 7300) at POST /mcp with --http.
 */
import { makeServer } from "./server";
import { serve } from "./serve";

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};

if (process.env.VITEST === undefined) {
  const brandId = arg("--brand") ?? process.env.BASEUNICORN_BRAND_ID;
  serve(() => makeServer({ brandId }), { name: "baseunicorn", defaultPort: 7300 });
}
