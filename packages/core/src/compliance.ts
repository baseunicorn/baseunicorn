/**
 * Compliance engine core (deterministic). Shared by the web kit generator and mcp/compliance-engine.
 * Rule `check` strings are field-presence hints written by humans, e.g.
 *   "label.batch and (label.mfg_date or label.expiry_date)"
 *   "category in [supplements, wellness-ayurveda] -> label.warnings and label.usage"
 * Anything the parser cannot evaluate returns `unknown`. Nothing here ever returns `pass` from judgement.
 */
import packsData from "../generated/packs.json";
import type { Finding, LabelCheckResult, LabelJson, ListingJson, Pack, PackRule } from "./schemas";

/** Packs compiled at build time. MCP servers can swap in packs read live from YAML with setPacks(). */
export let PACKS = packsData as unknown as Pack[];
export function setPacks(packs: Pack[]) {
  PACKS = packs;
}
export const DISCLAIMER =
  "Automated check, not legal advice. Rules marked unverified must be confirmed with a regulatory consultant before you print or list.";

export function listPacks(filter?: { country?: string; category?: string }) {
  return PACKS.filter((p) => {
    if (filter?.country && !(p.country === "global" || p.country.toUpperCase() === filter.country.toUpperCase())) return false;
    if (filter?.category) {
      const cats = Array.isArray(p.category) ? p.category : [p.category];
      if (!cats.includes("all") && !cats.some((c) => filter.category!.includes(c) || c.includes(filter.category!))) return false;
    }
    return true;
  }).map(({ rules, ...meta }) => ({ ...meta, rules: rules.length }));
}

/** Always global-packaged-goods, plus the country × category pack if one exists. */
export function resolvePacks(country: string, packSlug?: string | null): { packs: string[]; warnings: string[] } {
  const packs = ["global-packaged-goods"];
  const warnings: string[] = [];
  if (packSlug && PACKS.some((p) => p.slug === packSlug)) packs.push(packSlug);
  else warnings.push(`No ${country} pack for this category yet — pack coming soon. Only general packaged-goods rules were checked.`);
  return { packs, warnings };
}

type Ctx = { label: LabelJson; listing?: ListingJson; category?: string };

function present(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "number") return Number.isFinite(v);
  if (Array.isArray(v)) return v.length > 0 && v.some(present);
  if (typeof v === "object") return Object.values(v as Record<string, unknown>).some(present);
  return Boolean(v);
}

const MONTHS = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*[-/ ]?\s*\d{2,4}/i;

/** Field lookup with a few derived fields. Returns `undefined` for unknown namespaces. */
function lookup(ref: string, ctx: Ctx): { known: boolean; ok: boolean; note?: string } {
  const [ns, field] = ref.split(".");
  if (ns === "listing") {
    if (!ctx.listing) return { known: false, ok: false, note: "no listing data provided" };
    return { known: true, ok: present((ctx.listing as Record<string, unknown>)[field]) };
  }
  if (ns !== "label") return { known: false, ok: false };
  const l = ctx.label as Record<string, unknown>;
  switch (field) {
    case "fssai_license_number": {
      const v = String(l.fssai_license_number ?? "").replace(/\s/g, "");
      if (!v) return { known: true, ok: false };
      return /^\d{14}$/.test(v) ? { known: true, ok: true } : { known: true, ok: false, note: `"${v}" is not 14 digits` };
    }
    case "mfg_month_year": {
      const v = String(l.mfg_month_year ?? l.mfg_date ?? "");
      if (!v.trim()) return { known: true, ok: false };
      const ok = MONTHS.test(v) || /\b(0?[1-9]|1[0-2])[-/.](\d{2}|\d{4})\b/.test(v) || /\d{4}-\d{2}/.test(v);
      return { known: true, ok, note: ok ? undefined : `"${v}" does not show month and year` };
    }
    case "manufacturer":
    case "marketer": {
      const v = l[field] as { name?: string; address?: string } | undefined;
      return { known: true, ok: present(v?.name) && present(v?.address), note: present(v?.name) && !present(v?.address) ? "address missing" : undefined };
    }
    case "mrp": {
      const v = l.mrp;
      const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, ""));
      return { known: true, ok: present(v) && Number.isFinite(n) && n > 0 };
    }
    default:
      return { known: true, ok: present(l[field]) };
  }
}

type Tok = { t: "ref"; v: string } | { t: "and" } | { t: "or" } | { t: "(" } | { t: ")" };

function tokenize(expr: string): Tok[] | null {
  // Drop parentheticals that contain no field references, e.g. "(14 digits)".
  let e = expr;
  for (let i = 0; i < 3; i++) e = e.replace(/\(([^()]*)\)/g, (m, inner) => (/\b(label|listing)\.\w+/.test(inner) ? `[[${inner}]]` : " "));
  e = e.replace(/\[\[/g, "(").replace(/\]\]/g, ")");
  const re = /\b(label|listing)\.[a-z_]+\b|\band\b|\bor\b|\(|\)/gi;
  const toks: Tok[] = [];
  for (const m of e.matchAll(re)) {
    const s = m[0].toLowerCase();
    if (s === "and") toks.push({ t: "and" });
    else if (s === "or") toks.push({ t: "or" });
    else if (s === "(") toks.push({ t: "(" });
    else if (s === ")") toks.push({ t: ")" });
    else toks.push({ t: "ref", v: s });
  }
  // Collapse dangling operators (prose like "and matches listing" leaves "and" with nothing after).
  while (toks.length && (toks[toks.length - 1].t === "and" || toks[toks.length - 1].t === "or")) toks.pop();
  return toks.some((t) => t.t === "ref") ? toks : null;
}

type Eval = { value: boolean | null; missing: string[]; notes: string[] };

function evaluate(toks: Tok[], ctx: Ctx): Eval {
  let i = 0;
  const missing: string[] = [];
  const notes: string[] = [];
  const primary = (): boolean | null => {
    const t = toks[i++];
    if (!t) return null;
    if (t.t === "(") {
      const v = orExpr();
      if (toks[i]?.t === ")") i++;
      return v;
    }
    if (t.t === "ref") {
      const r = lookup(t.v, ctx);
      if (r.note) notes.push(`${t.v}: ${r.note}`);
      if (!r.known) return null;
      if (!r.ok) missing.push(t.v);
      return r.ok;
    }
    return null;
  };
  const andExpr = (): boolean | null => {
    let v = primary();
    while (toks[i]?.t === "and") {
      i++;
      const r = primary();
      v = v === false || r === false ? false : v === null || r === null ? null : true;
    }
    return v;
  };
  const orExpr = (): boolean | null => {
    let v = andExpr();
    while (toks[i]?.t === "or") {
      i++;
      const r = andExpr();
      v = v === true || r === true ? true : v === null || r === null ? null : false;
    }
    return v;
  };
  const value = orExpr();
  return { value, missing, notes };
}

/** Is this a rule that check_label should evaluate (vs licensing, marketing or finance rules)? */
export function isLabelRule(rule: PackRule): boolean {
  const c = rule.check ?? "";
  return /\b(label|listing)\.\w+/.test(c) || c.trim() === "claims-check" || isClaimsScan(rule) || /claims? ledger/.test(c);
}

/** A claims rule that scans text for wording (pack field `patterns`), e.g. IN-FSSAI-CLM-002 "boosts immunity". */
export const isClaimsScan = (rule: PackRule) => (rule.check ?? "").trim() === "claims-scan";

const patternCache = new Map<string, RegExp>();
/**
 * Deterministic claims scan: every distinct phrase in `text` that matches one of the rule's patterns, in order of
 * appearance, whitespace-collapsed. No model call. A match is a finding to review; no match proves nothing.
 */
export function matchClaims(rule: PackRule, text: string): string[] {
  const found = new Map<string, { phrase: string; at: number }>();
  for (const p of rule.patterns ?? []) {
    let re = patternCache.get(p);
    if (!re) patternCache.set(p, (re = new RegExp(p, "gi")));
    for (const m of text.matchAll(re)) {
      const phrase = m[0].replace(/\s+/g, " ").trim();
      const key = phrase.toLowerCase();
      if (phrase && !found.has(key)) found.set(key, { phrase, at: m.index ?? 0 });
    }
  }
  // "cure" inside "cure fatigue" is the same claim: keep the longer phrase.
  const all = [...found.keys()];
  return [...found.entries()]
    .filter(([k]) => !all.some((o) => o !== k && o.includes(k)))
    .sort((a, b) => a[1].at - b[1].at)
    .map(([, v]) => v.phrase);
}

/** The rule's fix with `{match}` filled in. */
export const claimFix = (rule: PackRule, match: string) => (rule.fix ?? "Remove or substantiate \"{match}\".").replace(/\{match\}/g, match);

const DISEASE = /\b(cure[sd]?|treat(s|ment)?|prevent(s|ion)?|heal(s)?|diabet|cancer|covid|hypertension|arthritis|disease|immunity booster)\b/i;

export function evaluateRule(rule: PackRule, pack: string, ctx: Ctx): Finding {
  const base = {
    rule_id: rule.id,
    title: rule.title,
    severity: rule.severity,
    source: rule.source ?? null,
    as_of: rule.as_of ?? null,
    verified: rule.status === "verified",
    rule_status: rule.status,
    pack,
  };
  let check = (rule.check ?? "").split(";")[0];

  // Claims wording rules: scan the declared claims for the rule's phrase patterns.
  if (isClaimsScan(rule)) {
    const claims = ctx.label.claims ?? [];
    const hits = matchClaims(rule, claims.join(". "));
    if (!hits.length) return { ...base, status: "pass", evidence: claims.length ? "No matching claim wording found." : "No claims declared on the label.", fix: "None." };
    return { ...base, status: "fail", evidence: `Claim wording found: ${hits.map((h) => `"${h}"`).join(", ")}`, fix: claimFix(rule, hits[0]) };
  }

  // Claims rules: deterministic screen for disease words; otherwise unknown (needs claims-check skill).
  if (check.trim() === "claims-check" || /claims? ledger/.test(check)) {
    const claims = ctx.label.claims ?? [];
    if (!claims.length) return { ...base, status: "pass", evidence: "No claims declared on the label.", fix: "None." };
    const bad = claims.filter((c) => DISEASE.test(c));
    if (bad.length)
      return { ...base, status: "fail", evidence: `Medicinal-sounding claim(s): ${bad.map((c) => `"${c}"`).join(", ")}`, fix: "Remove disease/treatment language or move to a permitted, substantiated claim. Run the claims-check skill." };
    return { ...base, status: "unknown", evidence: `${claims.length} claim(s) need substantiation: ${claims.map((c) => `"${c}"`).join(", ")}`, fix: "Attach evidence for each claim in the claims ledger (claims-substantiation skill)." };
  }

  // Implication: "category in [a, b] -> <expr>"
  const imp = check.match(/category\s+in\s+\[([^\]]+)\]\s*->\s*(.+)$/i);
  if (imp) {
    const cats = imp[1].split(",").map((s) => s.trim().toLowerCase());
    const cat = (ctx.category ?? ctx.label.category ?? "").toLowerCase();
    if (!cat) return { ...base, status: "unknown", evidence: "Category not provided.", fix: "Set the product category." };
    if (!cats.some((c) => cat === c || cat.includes(c) || c.includes(cat)))
      return { ...base, status: "pass", evidence: `Not applicable to category "${cat}".`, fix: "None." };
    check = imp[2];
  }
  if (rule.applies_to?.length && ctx.category && !rule.applies_to.some((a) => ctx.category!.includes(a) || a.includes(ctx.category!)))
    return { ...base, status: "pass", evidence: `Not applicable to category "${ctx.category}".`, fix: "None." };

  const toks = tokenize(check);
  if (!toks) return { ...base, status: "unknown", evidence: "Rule cannot be evaluated automatically.", fix: "Review manually against the source." };
  const r = evaluate(toks, ctx);
  if (r.value === null)
    return { ...base, status: "unknown", evidence: r.notes.join("; ") || "Not enough data to evaluate.", fix: "Provide the missing data or review manually." };
  if (r.value)
    return { ...base, status: "pass", evidence: `Found: ${toks.filter((t): t is { t: "ref"; v: string } => t.t === "ref").map((t) => t.v.split(".")[1]).join(", ")}.`, fix: "None." };
  const fields = [...new Set(r.missing.map((m) => m.split(".")[1].replace(/_/g, " ")))];
  return {
    ...base,
    status: "fail",
    evidence: `Missing or invalid: ${fields.join(", ")}${r.notes.length ? ` (${r.notes.join("; ")})` : ""}.`,
    fix: `Add ${fields.join(" and ")} to the label${rule.rule ? ` — ${rule.rule}` : "."}`,
  };
}

export function checkLabel(packSlugs: string[], label: LabelJson, opts?: { listing?: ListingJson; category?: string }): LabelCheckResult {
  const warnings: string[] = [];
  const findings: Finding[] = [];
  const ctx: Ctx = { label, listing: opts?.listing, category: opts?.category ?? label.category };
  for (const slug of packSlugs) {
    const pack = PACKS.find((p) => p.slug === slug);
    if (!pack) {
      warnings.push(`Pack "${slug}" not found.`);
      continue;
    }
    for (const rule of pack.rules) {
      if (rule.status === "superseded" || !isLabelRule(rule)) continue;
      findings.push(evaluateRule(rule, slug, ctx));
    }
  }
  // Verdict: only verified or baseline rules can block. Unverified failures ask for an expert.
  const failing = findings.filter((f) => f.status === "fail");
  const blocking = failing.filter((f) => f.severity === "blocker" && f.rule_status !== "unverified");
  const verdict = blocking.length ? "BLOCKED" : failing.length ? "FIX REQUIRED" : "PASS";
  const summary = {
    pass: findings.filter((f) => f.status.startsWith("pass")).length,
    fail: failing.length,
    unknown: findings.filter((f) => f.status === "unknown").length,
  };
  if (findings.some((f) => f.status === "fail" && f.rule_status === "unverified"))
    warnings.push("Some failing rules are unverified — they never block on their own. Check them with a consultant.");
  return { packs: packSlugs, findings, verdict, summary, disclaimer: DISCLAIMER, warnings };
}

/** Licences, registrations and other non-label obligations for a country × category. */
export function requiredLicences(packSlugs: string[]) {
  return PACKS.filter((p) => packSlugs.includes(p.slug)).flatMap((p) =>
    p.rules
      .filter((r) => !isLabelRule(r) && r.status !== "superseded")
      .map((r) => ({ rule_id: r.id, title: r.title, detail: r.rule ?? "", severity: r.severity, area: r.check ?? "other", source: r.source ?? null, as_of: r.as_of ?? null, verified: r.status === "verified", status: r.status, pack: p.slug })),
  );
}

export function checkClaims(claims: string[]) {
  return claims.map((claim) => {
    const disease = DISEASE.test(claim);
    const absolute = /\b(100%|best|guaranteed|clinically proven|no side effects|instant)\b/i.test(claim);
    return {
      claim,
      status: disease ? "fail" : absolute ? "unknown" : "unknown",
      risk: disease ? "high" : absolute ? "medium" : "low",
      note: disease
        ? "Medicinal / disease claim. Not allowed on foods, supplements or cosmetics in most markets."
        : absolute
          ? "Absolute or superlative claim. Needs strong evidence (and often a comparative study) — likely to be challenged."
          : "Needs substantiation in the claims ledger (study, COA or nutrition report).",
      source: "https://fssai.gov.in/cms/health-supplements.php",
    };
  });
}
