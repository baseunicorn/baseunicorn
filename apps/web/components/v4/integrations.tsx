import { REGISTRY, STATUS_LABEL, type CapabilityStatus } from "@baseunicorn/core/integrations";
import type { BrandSlug } from "@/lib/brand-icons";
import { BrandIcon } from "../brand-logo";

/**
 * FIG 07: tools by category. Status is the best status across the provider's capabilities in
 * core/integrations.ts, so a logo on this page never claims more than the registry does (rule 14).
 */
const RANK: CapabilityStatus[] = ["live", "beta", "partner_required", "report_import", "manual_handoff", "coming_soon"];
const best = (provider: string) => REGISTRY.filter((r) => r.provider === provider).map((r) => r.status).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0];

const GROUPS: { name: string; tools: { provider: string; name: string; slug?: BrandSlug }[] }[] = [
  { name: "Store", tools: [{ provider: "shopify", name: "Shopify", slug: "shopify" }] },
  { name: "Marketplaces", tools: [{ provider: "amazon", name: "Amazon" }] },
  { name: "Quick commerce", tools: [{ provider: "blinkit", name: "Blinkit" }, { provider: "zepto", name: "Zepto" }, { provider: "instamart", name: "Instamart", slug: "swiggy" }] },
  { name: "Payments", tools: [{ provider: "razorpay", name: "Razorpay", slug: "razorpay" }] },
  { name: "Shipping", tools: [{ provider: "shiprocket", name: "Shiprocket" }] },
  { name: "Accounts", tools: [{ provider: "zoho_books", name: "Zoho Books", slug: "zoho" }] },
  { name: "Ads", tools: [{ provider: "meta_ads", name: "Meta Ads", slug: "meta" }, { provider: "google_ads", name: "Google Ads", slug: "googleads" }] },
  { name: "Messaging", tools: [{ provider: "whatsapp_cloud", name: "WhatsApp", slug: "whatsapp" }] },
  { name: "Design", tools: [{ provider: "canva", name: "Canva" }] },
];

const TONE: Record<CapabilityStatus, string> = {
  live: "bg-brand-soft text-brand",
  beta: "bg-brand-soft text-brand",
  partner_required: "bg-amber-soft text-[#7a4e00]",
  report_import: "bg-amber-soft text-[#7a4e00]",
  manual_handoff: "border border-hair text-fg-2",
  coming_soon: "border border-hair text-fg-2",
};

export function Integrations() {
  return (
    <div>
      <div className="grid gap-px overflow-hidden rounded-[16px] border border-hair bg-hair sm:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <div key={g.name} className="spot bg-white p-5 transition-colors hover:bg-mist/40">
            <p className="fig text-fg-2">{g.name}</p>
            <ul className="mt-3 space-y-2.5">
              {g.tools.map((t) => {
                const s = best(t.provider);
                return (
                  <li key={t.provider} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 text-[15px] font-semibold text-fg">
                      {t.slug ? <BrandIcon slug={t.slug} className="size-[18px] text-fg/70" /> : <span aria-hidden className="flex size-[18px] items-center justify-center rounded-[5px] bg-mist text-[10px] font-bold text-fg-2">{t.name[0]}</span>}
                      {t.name}
                    </span>
                    {s && <span className={`tag ${TONE[s]}`}>{STATUS_LABEL[s]}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-fg-2">
        <b className="font-semibold text-fg">Beta</b> works today and is being tested on real stores. <b className="font-semibold text-fg">Manual handoff</b> means we prepare the work and you finish it in the partner&apos;s portal. <b className="font-semibold text-fg">Coming soon</b> is being built. A logo here never means connected.
      </p>
    </div>
  );
}
