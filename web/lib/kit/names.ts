import type { Category, Country } from "../catalog";

export type NameOption = {
  name: string;
  rationale: string;
  domain: { domain: string; status: "available" | "taken" | "unknown"; checkUrl: string };
  trademark: { registry: string; url: string; classes: string };
  handles: { platform: string; handle: string; url: string }[];
};

const STOP = new Set(
  "a an the and or for with of to in on at by from my our your is are be that this it its as into new best high low made make based using use daily ready premium natural organic healthy pure range brand product products".split(" "),
);

const ROOTS: Record<string, string[]> = {
  "food-beverage": ["Crave", "Bite", "Hearth", "Sip", "Grain", "Feast"],
  supplements: ["Vital", "Prime", "Pulse", "Core", "Root", "Nova"],
  beauty: ["Glow", "Bloom", "Velvet", "Dew", "Luma", "Silk"],
  "home-care": ["Fresh", "Clean", "Nest", "Bright", "Haven"],
  fashion: ["Thread", "Loom", "Drape", "Stitch", "Weave"],
  "footwear-accessories": ["Stride", "Step", "Trail", "Carry"],
  jewellery: ["Aura", "Gild", "Luxe", "Orbit", "Halo"],
  "baby-kids": ["Tiny", "Cub", "Sprout", "Nest", "Hug"],
  "pet-care": ["Paw", "Wag", "Furr", "Fetch", "Whisk"],
  "home-kitchen": ["Hearth", "Kin", "Forge", "Home", "Table"],
  electronics: ["Volt", "Pulse", "Wave", "Arc", "Flux"],
  "sports-fitness": ["Grit", "Peak", "Rally", "Stride", "Forge"],
  "wellness-ayurveda": ["Prana", "Veda", "Tulsi", "Rasa", "Bodhi"],
  "alcohol-regulated": ["Barrel", "Copper", "Ember", "Still", "Oak"],
  "gifting-stationery": ["Quill", "Folio", "Ink", "Paper", "Mint"],
};
const SUFFIXES = ["ly", "ora", "io", "ify", "eo", "ix", "a", "um"];
const SECOND = ["Lab", "Co", "Folk", "House", "Club", "Works", "Kind", "Theory"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export function keywords(text: string): string[] {
  return [...new Set(text.toLowerCase().replace(/[^a-z\s-]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !STOP.has(w)))];
}

/** Three deterministic candidate names from the idea text. Used when no model is configured. */
export function engineNames(idea: string, category: Category): { name: string; rationale: string }[] {
  const kw = keywords(idea);
  const seed = hash(idea + category.slug);
  const roots = ROOTS[category.slug] ?? ["Nova", "Prime", "Core"];
  const k1 = kw[0] ?? category.name.split(/\W/)[0].toLowerCase();
  const k2 = kw[1] ?? kw[0] ?? "good";
  const stem = k1.length > 5 ? k1.slice(0, 4) : k1.replace(/[aeiou]$/, "");
  const coined = cap(stem + SUFFIXES[seed % SUFFIXES.length]);
  const root = roots[seed % roots.length];
  const compound = `${root}${cap(k2.length > 6 ? k2.slice(0, 5) : k2)}`;
  const twoWord = `${roots[(seed >>> 3) % roots.length]} ${SECOND[(seed >>> 5) % SECOND.length]}`;
  const out = [
    { name: coined, rationale: `A coined word built from "${k1}" — short, ownable and easier to trademark than a descriptive name.` },
    { name: compound, rationale: `Blends a ${category.name.toLowerCase()} cue ("${root}") with what the product is about ("${k2}"). Descriptive enough to explain itself on a shelf.` },
    { name: twoWord, rationale: "A two-word brand that can stretch beyond the first SKU into a range." },
  ];
  // de-duplicate
  const seen = new Set<string>();
  return out.filter((o) => (seen.has(o.name.toLowerCase()) ? false : (seen.add(o.name.toLowerCase()), true)));
}

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** RDAP lookup on the .com (404 → not registered). Returns unknown on timeouts or errors. */
export async function checkDomain(domain: string): Promise<"available" | "taken" | "unknown"> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`https://rdap.org/domain/${domain}`, { signal: ctrl.signal, redirect: "follow", headers: { accept: "application/rdap+json" } });
    clearTimeout(timer);
    if (res.status === 404) return "available";
    if (res.ok) return "taken";
    return "unknown";
  } catch {
    return "unknown";
  }
}

const TM_CLASSES: Record<string, string> = {
  "food-beverage": "29, 30, 32", supplements: "5 (and 29/30 for food formats)", beauty: "3", "home-care": "3, 5", fashion: "25",
  "footwear-accessories": "18, 25", jewellery: "14", "baby-kids": "3, 5, 28", "pet-care": "31, 5", "home-kitchen": "8, 21",
  electronics: "9", "sports-fitness": "28, 25", "wellness-ayurveda": "5, 3, 30", "alcohol-regulated": "33 (32 for beer)", "gifting-stationery": "16",
};

export async function enrichNames(names: { name: string; rationale: string }[], country: Country, category: Category, opts?: { skipNetwork?: boolean }): Promise<NameOption[]> {
  return Promise.all(
    names.slice(0, 3).map(async ({ name, rationale }) => {
      const s = slugify(name);
      const domain = `${s}.com`;
      const status = opts?.skipNetwork ? "unknown" : await checkDomain(domain);
      return {
        name,
        rationale,
        domain: { domain, status, checkUrl: `https://lookup.icann.org/en/lookup?name=${domain}` },
        trademark: { registry: country.trademarkSearch.name, url: country.trademarkSearch.url, classes: TM_CLASSES[category.slug] ?? "—" },
        handles: [
          { platform: "Instagram", handle: `@${s}`, url: `https://www.instagram.com/${s}/` },
          { platform: "X", handle: `@${s}`, url: `https://x.com/${s}` },
          { platform: "YouTube", handle: `@${s}`, url: `https://www.youtube.com/@${s}` },
        ],
      };
    }),
  );
}
