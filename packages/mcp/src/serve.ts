import { createServer } from "node:http";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

export const text = (s: string) => ({ content: [{ type: "text" as const, text: s }] });
export const json = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }], structuredContent: data as Record<string, unknown> });

/**
 * Run an MCP server over stdio (default) or Streamable HTTP (`--http`, PORT env, POST /mcp).
 * HTTP mode is stateless: a fresh server + transport per request.
 */
export async function serve(make: () => McpServer, opts: { name: string; defaultPort: number }) {
  if (!process.argv.includes("--http")) {
    await make().connect(new StdioServerTransport());
    return;
  }
  const port = Number(process.env.PORT ?? opts.defaultPort);
  createServer(async (req, res) => {
    if (req.url === "/health") return void res.writeHead(200).end("ok");
    if (!req.url?.startsWith("/mcp")) return void res.writeHead(404).end();
    if (req.method !== "POST") return void res.writeHead(405, { allow: "POST" }).end();
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    let body: unknown;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return void res.writeHead(400).end("invalid JSON");
    }
    const server = make();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  }).listen(port, () => console.error(`[${opts.name}] MCP over HTTP on :${port}/mcp`));
}
