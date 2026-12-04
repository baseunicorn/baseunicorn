/**
 * Live latency and cost check for the free tools: 3 name runs (fast tier) + 3 audits (smart tier), about 6 model calls
 * and under ₹10 in total. Needs ANTHROPIC_API_KEY in apps/web/.env.local. Real calls cost money: ask Varun first.
 * Run: cd packages/core && pnpm exec tsx scripts/measure-free-tools.ts
 */
import { readFileSync } from "node:fs";
import { runAudit } from "../src/audit/index";
import { runFreeTool } from "../src/free/index";

for (const line of readFileSync(new URL("../../../apps/web/.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY missing");

const rows: string[] = [];
const fmt = (kind: string, label: string, m: { ms: number; modelCalls: number; inputTokens: number; outputTokens: number; costMicroUsd: number; source: string }) =>
  rows.push(`${kind}\t${label}\t${m.ms} ms\tcalls=${m.modelCalls}\tin=${m.inputTokens}\tout=${m.outputTokens}\t$${(m.costMicroUsd / 1e6).toFixed(5)}\t${m.source}`);

for (const idea of ["protein coffee for gym-goers", "ashwagandha sleep gummies", "millet cookies for kids' tiffin"]) {
  const r = await runFreeTool("names", { idea, country: "IN", category: idea.includes("cookies") ? "food-beverage" : "supplements" });
  fmt("names", idea, r.meta);
  console.log(idea, "→", (r.output as { candidates: { name: string; source: string }[] }).candidates.map((c) => `${c.name}${c.source === "ai" ? "" : "*"}`).join(", "));
}
const audits = [
  { url: "https://www.allbirds.com", country: "US", category: "footwear-accessories" },
  { url: "https://www.mamaearth.in", country: "IN", category: "beauty" },
  { amazon: { title: "Brewfuel Protein Coffee 1kg", bullets: ["20g protein per serve", "Real Arabica coffee"], description: "", price: 1299, mrp: 1999, rating: 3.8, reviewCount: 40, imageCount: 4 }, country: "IN", category: "supplements" },
];
for (const a of audits) {
  const r = await runAudit(a);
  fmt("audit", a.url ?? "amazon paste", r.meta);
  console.log(r.output.store.name, "→", r.output.summary.headline, "|", r.output.summary.firstFixes.join(" / "));
}
console.log("\n" + rows.join("\n"));
