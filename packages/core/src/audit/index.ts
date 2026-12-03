/**
 * Store audit (ARCHITECTURE §1.3 step 2, §5): public snapshot → deterministic rules → one smart-tier summary.
 * Without an API key (or if the call fails) the summary is written from the findings by code.
 */
import { z } from "zod";
import { anthropicCall, costMicroUsd, type StructuredCall } from "../free/model";
import type { ToolMeta } from "../free/schemas";
import { amazonSnapshot, fetchSnapshot, type Fetcher } from "./fetch";
import { runRules } from "./rules";
import { AuditInput, type AuditFinding, type AuditOutput, type Snapshot } from "./schemas";

export * from "./schemas";
export { AuditUrlError } from "./fetch";

const Summary = z.object({
  headline: z.string().describe("One sentence, under 15 words: the store's biggest opportunity"),
  body: z.string().describe("2-3 plain sentences for a non-technical founder. Name the store. No jargon."),
  firstFixes: z.array(z.string()).describe("Exactly 3 fixes in order, each under 14 words, starting with a verb"),
});

const SYSTEM = `You are a senior D2C operator reviewing a consumer brand's online store for its founder.
You get the audit findings as JSON. Summarise them honestly. Use only the facts in the findings: never invent numbers,
competitors or regulations. If a compliance finding says a rule is unverified, say it needs checking, not that it is broken.
Write in plain English for a busy founder.`;

export function fallbackSummary(storeName: string, findings: AuditFinding[], score: number): AuditOutput["summary"] {
  const high = findings.filter((f) => f.severity === "high");
  const top = (high.length ? high : findings).slice(0, 3);
  if (!top.length) return { headline: `${storeName} covers the basics well`, body: `We found no major gaps in what we could read. Score ${score}/100. Connect the store to track margin, stock and returns daily.`, firstFixes: [] };
  const areas = [...new Set(top.map((f) => f.area))].join(", ");
  return {
    headline: `${storeName}: first fix ${top[0].title.charAt(0).toLowerCase()}${top[0].title.slice(1).replace(/ \([^)]*\)$/, "")}`,
    body: `We found ${findings.length} issue${findings.length === 1 ? "" : "s"} (${high.length} high priority), mostly in ${areas}. Score ${score}/100. Fixing the three below should move sales or margin the most.`,
    firstFixes: top.map((f) => f.fix.split(/(?<=\.)\s/)[0]),
  };
}

export type AuditDeps = { fetcher?: Fetcher; call?: StructuredCall | null };

export async function runAudit(raw: unknown, deps: AuditDeps = {}): Promise<{ input: AuditInput; snapshot: Snapshot; output: AuditOutput; meta: ToolMeta }> {
  const t0 = performance.now();
  const input = AuditInput.parse(raw);
  const snapshot = input.amazon ? amazonSnapshot(input.amazon) : await fetchSnapshot(input.url!, deps.fetcher);
  const { findings, score, margin, compliance } = runRules(snapshot, input);

  let summary = fallbackSummary(snapshot.storeName, findings, score);
  let usage = { inputTokens: 0, outputTokens: 0 };
  const call = deps.call === null ? undefined : (deps.call ?? anthropicCall);
  if (call && findings.length) {
    const brief = { store: snapshot.storeName, platform: snapshot.platform, products: snapshot.products.length, score, margin, findings: findings.slice(0, 10).map(({ area, severity, title, evidence }) => ({ area, severity, title, evidence })) };
    const res = await call({ tier: "smart", system: SYSTEM, user: JSON.stringify(brief), schema: Summary, maxTokens: 1500 });
    usage = res.usage;
    if (res.data) summary = { ...res.data, firstFixes: res.data.firstFixes.slice(0, 3) };
  }
  const output: AuditOutput = {
    store: { name: snapshot.storeName, url: snapshot.url, platform: snapshot.platform, products: snapshot.products.length, sampled: Math.min(snapshot.products.length, 250), truncated: snapshot.truncated },
    score,
    findings,
    margin,
    compliance,
    summary,
    notes: snapshot.notes,
  };
  return {
    input,
    snapshot,
    output,
    meta: { ms: Math.round(performance.now() - t0), modelCalls: usage.inputTokens ? 1 : 0, ...usage, costMicroUsd: costMicroUsd("smart", usage), source: usage.inputTokens ? "ai" : "engine" },
  };
}
