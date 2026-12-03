import { REPO_URL } from "../commands";
import { categoryBySlug, countryByCode, formatMoney } from "../catalog";
import type { KitInput, KitSection } from "../schemas";
import { draftKit, hasAI, type AiKitDraft } from "./ai";
import { buildCostModel, costModelMarkdown } from "./costing";
import {
  engineAudit, engineChannels, engineCompliance, engineLaunch, enginePositioning, engineSpec, engineSuppliers, engineSummary, TEAMS,
} from "./engine";
import { engineNames, enrichNames } from "./names";

export const SECTION_META: Record<KitSection["key"], { title: string; team: string }> = {
  summary: { title: "Product & customer", team: TEAMS.strategy },
  names: { title: "Name options", team: TEAMS.brand },
  positioning: { title: "Positioning", team: TEAMS.brand },
  spec: { title: "Product spec", team: TEAMS.product },
  costing: { title: "Where the money goes", team: TEAMS.finance },
  compliance: { title: "Licences & label rules", team: TEAMS.regulatory },
  suppliers: { title: "Factories & suppliers", team: TEAMS.sourcing },
  channels: { title: "Where to sell", team: TEAMS.commerce },
  launch: { title: "30-day launch plan", team: TEAMS.leadership },
  audit: { title: "Brand audit", team: TEAMS.data },
};

export function sectionOrder(input: KitInput): KitSection["key"][] {
  const base: KitSection["key"][] = ["summary", "names", "positioning", "spec", "costing", "compliance", "suppliers", "channels", "launch"];
  return input.path === "brand" ? ["audit", ...base] : base;
}

const bullets = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");

/**
 * Generates the kit section by section. `useAI` lets callers force the deterministic engine
 * (e.g. stateless share links, where regenerating with a model on every view would cost money).
 */
export async function* generateKit(input: KitInput, opts: { useAI?: boolean; skipNetwork?: boolean } = {}): AsyncGenerator<KitSection> {
  const country = countryByCode(input.country);
  const category = categoryBySlug(input.category);
  const packSlug = category.packs[country.code] ?? null;

  const mrp = input.path === "idea" ? input.targetPrice : input.mrp;
  const model = buildCostModel({
    country, category, mrp,
    budget: input.path === "idea" ? input.budget : undefined,
    codShare: input.path === "brand" ? input.codShare : undefined,
    rtoRate: input.path === "brand" ? input.rtoRate : undefined,
    adShare: input.path === "brand" ? input.adSpendShare : undefined,
  });
  const f = (n: number) => formatMoney(n, country);

  // Kick off the model call first; deterministic sections stream while it runs.
  const useAI = (opts.useAI ?? true) && hasAI();
  const draftPromise: Promise<AiKitDraft | null> = useAI
    ? draftKit({
        idea: input.path === "idea" ? input.idea : input.productName,
        details: input.path === "idea" ? input.details : input.description,
        country: country.name, category: category.name,
        price: f(model.mrp), budget: f(model.firstBatch.budget),
        brandFacts: input.path === "brand" ? `Brand: ${input.brandName}\nProduct: ${input.productName}\nDescription: ${input.description}\nClaims: ${input.claims}\nChannels: ${input.channels.join(", ")}` : undefined,
      })
    : Promise.resolve(null);

  const compliance = engineCompliance(input, country, category);
  const mk = (key: KitSection["key"], source: KitSection["source"], data: unknown, markdown: string): KitSection => ({ key, title: SECTION_META[key].title, team: SECTION_META[key].team, source, data, markdown });

  // Brand path leads with the audit.
  if (input.path === "brand") {
    const audit = engineAudit(input, country, category, model, compliance);
    yield mk("audit", "engine", audit, `Score: **${audit.score}/100**\n\n| Area | Status | Finding | Fix | Owner |\n|---|---|---|---|---|\n${audit.items.map((i) => `| ${i.area} | ${i.status} | ${i.finding} | ${i.fix} | ${i.team} |`).join("\n")}`);
  }

  // Cost, compliance, suppliers, channels: fully deterministic, stream immediately.
  const costing = mk("costing", "engine", model, costModelMarkdown(model, country));
  const complianceSection = mk("compliance", "engine", compliance, [
    `Packs: ${compliance.packs.map((p) => `${p.slug} v${p.version} (as of ${p.as_of})`).join(", ")}`,
    ...compliance.warnings.map((w) => `> ${w}`),
    "", `Regulators: ${compliance.regulators.join("; ")}`, "",
    "**Licences & registrations**", "",
    "| Rule | Requirement | Severity | Source | As of | Status |", "|---|---|---|---|---|---|",
    ...compliance.licences.map((l) => `| ${l.rule_id} | ${l.title} | ${l.severity} | ${l.source ?? "—"} | ${l.as_of ?? "—"} | ${l.status} |`),
    "", "**Label checklist**", "",
    ...compliance.checklist.map((c) => `- [ ] ${c.title} (${c.rule_id}, ${c.severity}${c.source ? `, ${c.source}` : ""}${c.status === "unverified" ? ", unverified" : ""})`),
    ...(compliance.labelCheck ? ["", `**Label check verdict: ${compliance.labelCheck.verdict}**`, "", "| Rule | Status | Evidence | Fix | Source |", "|---|---|---|---|---|", ...compliance.labelCheck.findings.map((x) => `| ${x.rule_id} | ${x.status} | ${x.evidence} | ${x.fix} | ${x.source ?? "baseline"} |`)] : []),
    "", `_${compliance.disclaimer}_`,
  ].join("\n"));
  const suppliers = engineSuppliers(country, category);
  const suppliersSection = mk("suppliers", "engine", suppliers, [suppliers.note, "", ...suppliers.briefs.map((b) => `- **${b.need}:** ${b.ask}`), "", "| Source | Type | Status | Link |", "|---|---|---|---|", ...suppliers.shortlist.map((s) => `| ${s.name} | ${s.need} | ${s.verified} | ${s.url ?? "—"} |`)].join("\n"));
  const channels = engineChannels(country, category, model);
  const channelsSection = mk("channels", "engine", channels, ["**Start with**", ...channels.recommended.map((c) => `- **${c.channel}** (${c.start}) — ${c.role}. ${c.why}`), "", "**Later**", ...channels.later.map((c) => `- **${c.channel}** — ${c.why}`)].join("\n"));
  const launch = engineLaunch(input, country, category, packSlug);
  const launchSection = mk("launch", "engine", launch, launch.weeks.map((w) => `**Week ${w.week}: ${w.theme}**\n${w.tasks.map((t) => `- [ ] ${t.task} — ${t.team}${t.approval ? " · needs your approval" : ""}`).join("\n")}`).join("\n\n"));

  // Wait for the model (or fall straight through).
  const draft = await draftPromise;
  const src: KitSection["source"] = draft ? "ai" : "engine";

  const summary = draft?.summary ?? engineSummary(input, country, category);
  yield mk("summary", src, summary, `**${summary.headline}**\n\n${summary.product}\n\n**Customer:** ${summary.customer}\n\n**Pains**\n${bullets(summary.pains)}\n\n**Where they shop:** ${summary.whereTheyShop.join(", ")}\n\n**Risks**\n${bullets(summary.risks)}`);

  const rawNames =
    input.path === "brand"
      ? [{ name: input.brandName || input.productName, rationale: "Your current brand name — checked for domain, trademark and handle availability." }]
      : draft?.names?.length ? draft.names.slice(0, 3) : engineNames(input.idea, category);
  const names = await enrichNames(rawNames, country, category, { skipNetwork: opts.skipNetwork });
  yield mk("names", input.path === "brand" ? "engine" : src, { options: names }, names.map((n) => `### ${n.name}\n${n.rationale}\n- Domain: ${n.domain.domain} — ${n.domain.status}\n- Trademark knockout: ${n.trademark.registry} (${n.trademark.url}), classes ${n.trademark.classes}\n- Handles: ${n.handles.map((h) => `${h.platform} ${h.handle}`).join(", ")}`).join("\n\n"));

  const brandName = names[0]?.name ?? "Your brand";
  const positioning = draft?.positioning ?? enginePositioning(input, category, brandName);
  yield mk("positioning", src, positioning, `> ${positioning.statement}\n\n**Pitch:** ${positioning.pitch}\n\n**Pillars**\n${bullets(positioning.pillars)}\n\n**Proof points**\n${bullets(positioning.proofPoints)}\n\n**Tone:** ${positioning.tone.join(", ")}`);

  const engineSpecData = engineSpec(input, category, model, country);
  const spec = draft && input.path === "idea" ? { ...engineSpecData, ...draft.spec } : engineSpecData;
  yield mk("spec", draft && input.path === "idea" ? "ai" : "engine", spec, [
    `**Format:** ${spec.format} · **Pack size:** ${spec.packSize} · **Shelf life:** ${spec.shelfLife}`,
    `**Maker:** ${spec.makerType}`,
    spec.facts ? "\n" + spec.facts.map((x) => `- ${x.label}: ${x.value}`).join("\n") : "",
    spec.components.length ? "\n| Item | Spec | Note |\n|---|---|---|\n" + spec.components.map((c) => `| ${c.item} | ${c.spec} | ${c.note} |`).join("\n") : "",
    `\n**Tests:** ${spec.tests.join("; ")}`,
    `\n**Open questions**\n${bullets(spec.openQuestions)}`,
  ].join("\n"));

  yield costing;
  yield complianceSection;
  yield suppliersSection;
  yield channelsSection;
  yield launchSection;
}

export function kitMarkdown(title: string, input: KitInput, sections: KitSection[]): string {
  const country = countryByCode(input.country);
  const category = categoryBySlug(input.category);
  const order = sectionOrder(input);
  const sorted = [...sections].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return [
    `# ${title}`,
    `_${category.name} · ${country.name} · generated by BaseUnicorn (${REPO_URL})_`,
    "",
    ...sorted.flatMap((s, i) => [`## ${i + 1}. ${s.title}`, `_Owner: ${s.team}_`, "", s.markdown, ""]),
    "---",
    "Numbers are first-pass assumptions — replace them with real quotes. Compliance output is not legal advice.",
  ].join("\n");
}

export function kitTitle(input: KitInput) {
  return input.path === "idea" ? input.idea : `${input.brandName ? input.brandName + " — " : ""}${input.productName}`;
}
