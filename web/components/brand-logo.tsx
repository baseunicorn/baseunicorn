import { BRAND_ICONS, type BrandSlug } from "@/lib/brand-icons";

/** A brand mark from Simple Icons, drawn in currentColor (or its brand colour with `color`). */
export function BrandIcon({ slug, className = "h-5 w-5", color = false }: { slug: BrandSlug; className?: string; color?: boolean }) {
  const i = BRAND_ICONS[slug];
  return (
    <svg viewBox="0 0 24 24" className={className} fill={color ? i.hex : "currentColor"} role="img" aria-label={i.title}>
      <path d={i.path} />
    </svg>
  );
}

/** Generic marks for tools Simple Icons does not carry (these are not the brands' own logos). */
const GENERIC: Record<string, React.ReactNode> = {
  terminal: <><rect x="2.5" y="4" width="19" height="16" rx="3" /><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5" /></>,
  clip: <path d="M16.5 7.5l-7 7a2 2 0 0 0 2.8 2.8l7.4-7.4a4 4 0 0 0-5.6-5.6L6.6 11.8a6 6 0 0 0 8.5 8.5l5.4-5.4" />,
  box: <><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /></>,
  bolt: <path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" />,
  bag: <><path d="M5 8h14l-1 12.5H6z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  grid: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h8M6 8v8M18 8v8M8 18h8" /></>,
  shield: <path d="M12 2.5l8 3v6c0 4.7-3.4 8.3-8 10-4.6-1.7-8-5.3-8-10v-6z" />,
};

export function GenericIcon({ name, className = "h-5 w-5" }: { name: keyof typeof GENERIC | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {GENERIC[name] ?? GENERIC.box}
    </svg>
  );
}

export type Tool = { name: string; slug?: BrandSlug; generic?: string };

/** Logo + name, inline. */
export function ToolMark({ tool, className = "", iconClass = "h-5 w-5" }: { tool: Tool; className?: string; iconClass?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {tool.slug ? <BrandIcon slug={tool.slug} className={iconClass} /> : <GenericIcon name={tool.generic ?? "box"} className={iconClass} />}
      <span>{tool.name}</span>
    </span>
  );
}

/** Commerce stack BaseUnicorn plugs into (ticker strips). Brands Simple Icons lacks get a neutral glyph. */
export const STACK: Tool[] = [
  { name: "Shopify", slug: "shopify" },
  { name: "Razorpay", slug: "razorpay" },
  { name: "Meta Ads", slug: "meta" },
  { name: "Google Ads", slug: "googleads" },
  { name: "Shiprocket", generic: "box" },
  { name: "Amazon", generic: "bag" },
  { name: "Flipkart", generic: "bag" },
  { name: "Blinkit", generic: "bolt" },
  { name: "Zepto", generic: "bolt" },
  { name: "WhatsApp", slug: "whatsapp" },
  { name: "PostHog", slug: "posthog" },
  { name: "ONDC", generic: "grid" },
  { name: "FoSCoS", generic: "shield" },
];

/** Open infrastructure BaseUnicorn runs on. */
export const INFRA: Tool[] = [
  { name: "Paperclip", generic: "clip" },
  { name: "Docker", slug: "docker" },
  { name: "PostgreSQL", slug: "postgresql" },
  { name: "Redis", slug: "redis" },
  { name: "Vercel", slug: "vercel" },
  { name: "GitHub", slug: "github" },
  { name: "Anthropic", slug: "anthropic" },
];
