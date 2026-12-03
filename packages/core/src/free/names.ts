/**
 * Brand name ideas (ARCHITECTURE §5): deterministic candidates from kit/names.ts, plus at most one fast-tier call,
 * then one filter for banned words, length and pronounceability. Works with no API key.
 */
import { z } from "zod";
import { categoryBySlug } from "../catalog";
import { engineNames, keywords } from "../kit/names";
import { costMicroUsd, type StructuredCall } from "./model";
import type { NameCandidate, NamesInput, NamesOutput, ToolMeta } from "./schemas";
import { closestBrand } from "./trademark";

/** Words a consumer brand name should not carry: regulated or misleading claims, offensive words, generic filler. */
const BANNED = [
  // health and regulated claims (FSSAI, FDA, ASA all police these in names too)
  "cure", "heal", "doctor", "dr", "clinic", "pharma", "medic", "rx", "remedy", "therapy", "immun", "detox", "slim", "diet",
  "organic", "certified", "approved", "official", "govt", "ayush", "fda", "fssai", "iso", "natural", "pure",
  // superlatives that read as claims
  "best", "number1", "no1", "guaranteed", "miracle", "instant",
  // offensive or awkward
  "sex", "porn", "kill", "dead", "drug", "dope", "weed", "nazi", "anal", "butt", "damn", "hell", "shit", "fuck", "piss", "crap",
];
/** Word parts split on spaces and camel case: "CureVita" → cure, vita. */
const parts = (name: string) => name.split(/[\s-]+|(?<=[a-z])(?=[A-Z])/).map((p) => p.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
/** Short banned words (dr, rx, iso…) must be a whole part; longer ones match at the start of a part ("Curevita"), never mid-word ("Dreamora", "Secure"). */
export function bannedWord(name: string): string | null {
  for (const part of parts(name)) for (const w of BANNED) if (w.length <= 3 ? part === w : part.startsWith(w)) return w;
  return null;
}

const MIN = 4;
const MAX = 14;

const VOWELS = /[aeiouy]/;
/** 0-100. A rough English-and-Hinglish rhythm check: vowels present, no long consonant or vowel runs, no odd letter pairs. */
export function pronounceability(name: string): number {
  const s = name.toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return 0;
  let score = 100;
  if (!VOWELS.test(s)) score -= 70;
  const consRuns = s.split(/[aeiouy]+/).filter(Boolean);
  const vowRuns = s.match(/[aeiouy]+/g) ?? [];
  for (const run of consRuns) if (run.length >= 4) score -= 40;
  else if (run.length === 3 && !/^(str|spr|scr|thr|chr|shr|sch|ght|nch|tch|rst|nst|mpl|ntr)$/.test(run)) score -= 15;
  for (const run of vowRuns) if (run.length >= 3) score -= 20;
  if (/(.)\1\1/.test(s)) score -= 30;
  if (/q(?!u)/.test(s)) score -= 20;
  if (/[xzqj].*[xzqj]/.test(s)) score -= 10;
  if (/^(ng|nk|rt|lt|ts|pn|tl|dl)/.test(s)) score -= 25;
  const ratio = (vowRuns.join("").length || 0) / s.length;
  if (ratio < 0.2) score -= 20;
  if (ratio > 0.7) score -= 15;
  if (s.length > 11) score -= (s.length - 11) * 5;
  return Math.max(0, Math.min(100, score));
}

export type Verdict = { ok: true; score: number } | { ok: false; reason: string };
/** The one filter every candidate goes through, AI or engine. */
export function screenName(name: string, category: string): Verdict {
  const letters = name.replace(/[^a-z]/gi, "");
  if (letters.length < MIN) return { ok: false, reason: `Too short (under ${MIN} letters)` };
  if (letters.length > MAX) return { ok: false, reason: `Too long (over ${MAX} letters)` };
  if (/\d/.test(name)) return { ok: false, reason: "Contains digits" };
  if (/(.)\1\1/i.test(name)) return { ok: false, reason: "Three of the same letter in a row" };
  if (name.trim().split(/\s+/).length > 2) return { ok: false, reason: "More than two words" };
  const banned = bannedWord(name);
  if (banned) return { ok: false, reason: `Contains "${banned}" (a claim word or an offensive word)` };
  const score = pronounceability(name);
  if (score < 55) return { ok: false, reason: "Hard to say out loud" };
  const near = closestBrand(name, category);
  if (near && near.score >= 85) return { ok: false, reason: `Too close to an existing brand (${near.brand})` };
  return { ok: true, score };
}

const ROOT_EXTRA = ["Kin", "Oro", "Vela", "Mira", "Tava", "Sana", "Lumo", "Ziva", "Arlo", "Nilo", "Rhea", "Sol"];
const SUFFIXES = ["ly", "ora", "io", "eo", "a", "ano", "elle", "ix", "um", "ova"];
const PREFIXES = ["Go", "My", "Hey", "True", "Every", "Good"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** 16+ deterministic candidates: the kit's three, then coined, compound and prefixed variants of the idea's keywords. */
export function engineCandidates(idea: string, categorySlug: string): { name: string; rationale: string }[] {
  const category = categoryBySlug(categorySlug);
  const kw = keywords(idea);
  // Drop the kit's compounds that end in a chopped-off keyword ("RootCooki"): they read as typos.
  // Single coined words ("Protora") are stems on purpose and stay.
  const chopped = (n: string) => {
    const parts = n.split(/(?=[A-Z])|\s+/).filter(Boolean);
    return parts.length > 1 && parts.some((p) => kw.some((w) => p.length >= 3 && p.length < w.length && w.startsWith(p.toLowerCase())));
  };
  const out = engineNames(idea, category).filter((c) => !chopped(c.name));
  const words = kw.length ? kw.slice(0, 4) : [category.name.split(/\W/)[0].toLowerCase()];
  const seed = hash(idea + categorySlug);
  words.forEach((w, i) => {
    const stem = w.length > 5 ? w.slice(0, 4) : w.replace(/[aeiou]$/, "");
    const s1 = SUFFIXES[(seed + i) % SUFFIXES.length];
    const s2 = SUFFIXES[(seed + i * 3 + 1) % SUFFIXES.length];
    out.push({ name: cap(stem + s1), rationale: `Coined from "${w}": short, ownable and easier to register than a plain word.` });
    out.push({ name: cap(stem + s2), rationale: `A softer coined form of "${w}" that reads well on a small pack.` });
    if (w.length <= 7) out.push({ name: `${PREFIXES[(seed >>> (i + 2)) % PREFIXES.length]}${cap(w)}`, rationale: `Friendly and direct: says what it is ("${w}") with a light hook in front.` });
  });
  const short = words.filter((w) => w.length <= 6);
  for (let i = 0; i < Math.min(4, short.length * 2); i++) {
    const root = ROOT_EXTRA[(seed + i * 5) % ROOT_EXTRA.length];
    const w = short[i % short.length];
    out.push({ name: `${root}${cap(w)}`, rationale: `Pairs an easy two-syllable root ("${root}") with the product cue "${w}".` });
  }
  return out;
}

const AiNames = z.object({ names: z.array(z.object({ name: z.string(), rationale: z.string() })) });
const SYSTEM = `You name consumer brands. Return 12 original brand names for the product.
Rules: 4-12 letters, at most two words, easy to say in English and Hindi, no real existing brand names, no health or
superlative claims (no cure, doctor, organic, best, pure, natural), no digits. Mix coined words, compounds and short real words.
Each rationale is one plain sentence under 12 words.`;

export async function runNames(input: NamesInput, call?: StructuredCall): Promise<{ output: NamesOutput; meta: Omit<ToolMeta, "ms"> }> {
  const category = categoryBySlug(input.category);
  let ai: { name: string; rationale: string }[] = [];
  let usage = { inputTokens: 0, outputTokens: 0 };
  let modelCalls = 0;
  if (call) {
    const res = await call({ tier: "fast", system: SYSTEM, user: `Product: ${input.idea}\nCategory: ${category.name}\nCountry: ${input.country}`, schema: AiNames, maxTokens: 1200 });
    usage = res.usage;
    modelCalls = res.usage.inputTokens > 0 ? 1 : 0;
    ai = res.data?.names ?? [];
  }
  const seen = new Set<string>();
  const candidates: NameCandidate[] = [];
  const rejected: NamesOutput["rejected"] = [];
  const consider = (list: { name: string; rationale: string }[], source: "ai" | "engine") => {
    for (const c of list) {
      const name = c.name.trim().replace(/\s+/g, " ");
      const key = name.toLowerCase().replace(/[^a-z]/g, "");
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const v = screenName(name, input.category);
      if (v.ok) candidates.push({ name, rationale: c.rationale.trim(), pronounceability: v.score, source });
      else rejected.push({ name, reason: v.reason });
    }
  };
  consider(ai, "ai");
  if (candidates.length < 12) consider(engineCandidates(input.idea, input.category), "engine");
  const kept = candidates.slice(0, 12);
  const source = kept.some((c) => c.source === "ai") ? "ai" : "engine";
  return {
    output: { candidates: kept, rejected: rejected.slice(0, 8) },
    meta: { modelCalls, ...usage, costMicroUsd: costMicroUsd("fast", usage), source },
  };
}
