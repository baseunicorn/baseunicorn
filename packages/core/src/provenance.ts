/**
 * Provenance and trust for every number BaseUnicorn shows (SPEC_v2 §10.3, §15.2; IDEA.md law 6).
 * A metric is never a bare number: it carries the status of its weakest input and the formula version.
 */
import { z } from "zod";

/** How trustworthy one fact is. Ordered from best to worst. */
export const DataStatus = z.enum(["verified", "estimated", "stale", "missing", "conflict"]);
export type DataStatus = z.infer<typeof DataStatus>;

/** Where one input to a calculation came from. */
export const InputKind = z.enum([
  "actual_provider_value",
  "actual_manual_verified",
  "estimated_profile_default",
  "missing",
  "conflicting",
]);
export type InputKind = z.infer<typeof InputKind>;

export const MetricInput = z.object({
  key: z.string(),
  kind: InputKind,
  source: z.string().optional(), // provider key or "manual"
  asOf: z.coerce.date().optional(),
  note: z.string().optional(),
});
export type MetricInput = z.infer<typeof MetricInput>;

export const MetricValue = z.object({
  key: z.string(), // e.g. "cm2"
  value: z.number().int().nullable(), // minor units or a count; null when it can't be computed
  currency: z.string().length(3).optional(),
  status: DataStatus,
  inputs: z.array(MetricInput),
  formulaVersion: z.string(),
  asOf: z.coerce.date(),
});
export type MetricValue = z.infer<typeof MetricValue>;

const RANK: Record<DataStatus, number> = { verified: 0, estimated: 1, stale: 2, missing: 3, conflict: 4 };

const statusOfInput = (i: MetricInput, freshForMs: number | null, now: Date): DataStatus => {
  if (i.kind === "conflicting") return "conflict";
  if (i.kind === "missing") return "missing";
  if (i.kind === "estimated_profile_default") return "estimated";
  if (freshForMs !== null && i.asOf && now.getTime() - i.asOf.getTime() > freshForMs) return "stale";
  return "verified";
};

/** A metric is as trustworthy as its worst input. `freshForMs` null = no freshness rule. */
export function metricStatus(inputs: MetricInput[], opts: { freshForMs: number | null; now: Date }): DataStatus {
  if (inputs.length === 0) return "missing";
  return inputs
    .map((i) => statusOfInput(i, opts.freshForMs, opts.now))
    .reduce((worst, s) => (RANK[s] > RANK[worst] ? s : worst), "verified" as DataStatus);
}

/** Plain-language reason, e.g. "estimated — 2 of 8 inputs are profile defaults (unit_cost)". */
export function completenessLabel(m: Pick<MetricValue, "status" | "inputs">): string {
  if (m.status === "verified") return "verified";
  const weak = m.inputs.filter((i) => i.kind !== "actual_provider_value" && i.kind !== "actual_manual_verified");
  const keys = [...new Set(weak.map((i) => i.key))].join(", ");
  return weak.length
    ? `${m.status} — ${weak.length} of ${m.inputs.length} inputs not verified (${keys})`
    : `${m.status} — inputs older than the freshness limit`;
}

/** Share of key metrics that are verified (0–100). Gates autonomy above `ask` (BUILD_PLAN_V2 V2-1). */
export function trustScore(metrics: Pick<MetricValue, "status">[]): number {
  if (metrics.length === 0) return 0;
  return Math.round((100 * metrics.filter((m) => m.status === "verified").length) / metrics.length);
}

/** Builds a metric: status from its inputs (worst wins), stamped with the formula version and time. */
export function metric(
  key: string,
  value: number | null,
  inputs: MetricInput[],
  o: { formulaVersion: string; asOf: Date; currency?: string; freshForMs: number | null },
): MetricValue {
  return { key, value, ...(o.currency ? { currency: o.currency } : {}), status: value == null ? "missing" : metricStatus(inputs, { freshForMs: o.freshForMs, now: o.asOf }), inputs, formulaVersion: o.formulaVersion, asOf: o.asOf };
}

/** Re-checks a stored metric against the clock (a snapshot that was fresh at noon can be stale by night). */
export function currentStatus(m: Pick<MetricValue, "value" | "inputs">, freshForMs: number | null, now = new Date()): DataStatus {
  return m.value == null ? "missing" : metricStatus(m.inputs.map((i) => ({ ...i, asOf: i.asOf ? new Date(i.asOf) : undefined })), { freshForMs, now });
}
