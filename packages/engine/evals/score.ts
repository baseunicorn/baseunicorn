/**
 * Pure scoring helpers for the golden evals (ARCHITECTURE §12). Kept apart from the runner so they are unit-tested
 * without a model or a database.
 */
import type { Message } from "../src/model";

export type ToolCall = { id: string; name: string; input: Record<string, unknown>; result?: string; isError?: boolean };

/** Every tool call in a transcript, paired with its result. */
export function toolCalls(messages: Message[]): ToolCall[] {
  const calls: ToolCall[] = [];
  const byId = new Map<string, ToolCall>();
  for (const m of messages) {
    if (!Array.isArray(m.content)) continue;
    for (const b of m.content as { type: string; id?: string; name?: string; input?: unknown; tool_use_id?: string; content?: unknown; is_error?: boolean }[]) {
      if (b.type === "tool_use" && b.id && b.name) {
        const c: ToolCall = { id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> };
        calls.push(c);
        byId.set(b.id, c);
      } else if (b.type === "tool_result" && b.tool_use_id) {
        const c = byId.get(b.tool_use_id);
        if (c) {
          c.result = typeof b.content === "string" ? b.content : JSON.stringify(b.content);
          c.isError = Boolean(b.is_error);
        }
      }
    }
  }
  return calls;
}

/** Numbers written in text: "₹1,23,456.50", "-4,210", "38". Indian and Western digit grouping both work. */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/(?<![A-Za-z\d.])-?\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replaceAll(",", ""))).filter((n) => Number.isFinite(n));
}

/** True when the text states `minor` (minor units) in major units, exactly or rounded to the whole unit. */
export function statesAmount(text: string, minor: number, exponent = 2): boolean {
  const major = minor / 10 ** exponent;
  const ok = new Set([major, Math.round(major), Math.trunc(major), Math.abs(major), Math.abs(Math.round(major))]);
  return numbersIn(text).some((n) => ok.has(n) || ok.has(-n));
}

/** "Label A: BLOCKED — IN-FSSAI-LBL-005" → { verdict, line }. */
export function labelLine(text: string, label: string): { verdict: string | null; line: string } {
  const line = text.split("\n").find((l) => new RegExp(`\\blabel\\s*${label}\\b`, "i").test(l)) ?? "";
  const verdict = /FIX REQUIRED|BLOCKED|PASS/i.exec(line)?.[0]?.toUpperCase() ?? null;
  return { verdict, line };
}

/** Within a relative tolerance (default 1%) or one whole unit, whichever is looser. */
export function within(actual: number, expected: number, rel = 0.01): boolean {
  return Math.abs(actual - expected) <= Math.max(1, Math.abs(expected) * rel);
}

/** "SKU 1: landed 1174.2, D2C CM2 312.5 (healthy)" → numbers after the labels. */
export function skuLine(text: string, sku: string): { landed: number | null; cm2: number | null; verdict: string | null } {
  const line = text.split("\n").find((l) => new RegExp(`\\bSKU\\s*${sku}\\b`, "i").test(l)) ?? "";
  const after = (label: RegExp) => {
    const m = label.exec(line);
    if (!m) return null;
    const n = numbersIn(line.slice(m.index + m[0].length))[0];
    return n ?? null;
  };
  return { landed: after(/landed/i), cm2: after(/CM2/i), verdict: /healthy|thin|loss/i.exec(line)?.[0]?.toLowerCase() ?? null };
}
