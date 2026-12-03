/**
 * Country and category reference data used by the deterministic kit engine.
 * Every number here is an ASSUMPTION for first-pass modelling. The kit labels them as such and
 * tells the founder to replace them with real quotes. Tax rates must be confirmed by a CA/accountant.
 */
import type { CategorySlug, CountryCode } from "./schemas";

export type Category = {
  slug: CategorySlug;
  name: string;
  emoji: string;
  /** Packs that cover this category, by country. */
  packs: Partial<Record<CountryCode, string>>;
  /** Typical product cost (ex-packaging) as a share of MRP for a healthy brand. */
  cogsShare: number;
  /** Packaging + labelling as a share of MRP. */
  packShare: number;
  /** Typical MRP ÷ landed-cost multiple brands in this category aim for. */
  markup: number;
  /** Assumed Indian GST rate (post Sept-2025 rationalisation). Confirm HSN with a CA. */
  gstIN: number;
  formats: string[];
  makerType: string;
  tests: string[];
  regulatorsIN: string[];
  regulatorsUS: string[];
  amazonReferralIN: number;
  shelfLifeMonths: number | null;
  claimRisk: "high" | "medium" | "low";
  quickCommerceFit: "strong" | "ok" | "weak";
  rawMaterials: string[];
};

export const CATEGORIES: Category[] = [
  {
    slug: "food-beverage", name: "Food & beverage", emoji: "🥫",
    packs: { IN: "in-food-supplements" },
    cogsShare: 0.28, packShare: 0.07, markup: 3, gstIN: 5,
    formats: ["Ready-to-eat snack", "Beverage (RTD)", "Mix / powder", "Spread / sauce"],
    makerType: "FSSAI-licensed food co-packer",
    tests: ["Nutrition analysis (NABL lab)", "Microbiology", "Shelf-life (accelerated + real-time)", "Heavy metals / pesticide residue (if applicable)"],
    regulatorsIN: ["FSSAI", "Legal Metrology", "CPCB (EPR)"], regulatorsUS: ["FDA (food facility registration, Nutrition Facts)", "FTC (advertising claims)"],
    amazonReferralIN: 0.08, shelfLifeMonths: 9, claimRisk: "medium", quickCommerceFit: "strong",
    rawMaterials: ["Base ingredients", "Flavours", "Preservatives (if any)", "Primary pack (pouch/bottle)"],
  },
  {
    slug: "supplements", name: "Supplements & nutrition", emoji: "💊",
    packs: { IN: "in-food-supplements" },
    cogsShare: 0.14, packShare: 0.06, markup: 5.5, gstIN: 18,
    formats: ["Capsules / tablets", "Powder (tub or sachets)", "Gummies", "Effervescent", "Liquid shot"],
    makerType: "FSSAI-licensed nutraceutical contract manufacturer (CM)",
    tests: ["Assay of actives (NABL lab)", "Microbiology", "Heavy metals", "Stability study", "COA per batch"],
    regulatorsIN: ["FSSAI (Health Supplements & Nutraceuticals Regulations 2022)", "Legal Metrology", "CPCB (EPR)", "ASCI (advertising)"],
    regulatorsUS: ["FDA (DSHEA, Supplement Facts, cGMP 21 CFR 111)", "FTC (health claims)"],
    amazonReferralIN: 0.11, shelfLifeMonths: 24, claimRisk: "high", quickCommerceFit: "ok",
    rawMaterials: ["Active ingredients / extracts", "Excipients", "Capsule shells or base", "Flavour & sweetener"],
  },
  {
    slug: "beauty", name: "Beauty & personal care", emoji: "🧴",
    packs: {},
    cogsShare: 0.14, packShare: 0.1, markup: 5, gstIN: 18,
    formats: ["Serum", "Cream / lotion", "Cleanser", "Sunscreen", "Hair oil / shampoo"],
    makerType: "Licensed cosmetics manufacturer (loan licence)",
    tests: ["Stability & compatibility", "Microbial challenge (PET)", "Dermatological patch test (if claimed)", "SPF test (sunscreens)"],
    regulatorsIN: ["CDSCO (Cosmetics Rules 2020)", "Legal Metrology", "CPCB (EPR)"], regulatorsUS: ["FDA (MoCRA registration & listing)", "FTC"],
    amazonReferralIN: 0.09, shelfLifeMonths: 24, claimRisk: "high", quickCommerceFit: "ok",
    rawMaterials: ["Actives", "Emulsifiers & base", "Preservative system", "Fragrance", "Airless pump / bottle"],
  },
  {
    slug: "home-care", name: "Home care", emoji: "🧽",
    packs: {}, cogsShare: 0.22, packShare: 0.1, markup: 3.2, gstIN: 18,
    formats: ["Liquid cleaner", "Detergent", "Dishwash", "Air care"],
    makerType: "Chemical / home-care contract manufacturer",
    tests: ["Efficacy test", "pH & stability", "Material safety data sheet (MSDS)"],
    regulatorsIN: ["BIS (where notified)", "Legal Metrology", "CPCB (EPR)", "Insecticides Act (for pest products)"], regulatorsUS: ["EPA (if antimicrobial)", "CPSC labelling"],
    amazonReferralIN: 0.08, shelfLifeMonths: 24, claimRisk: "medium", quickCommerceFit: "strong",
    rawMaterials: ["Surfactants", "Fragrance", "Bottles & triggers"],
  },
  {
    slug: "fashion", name: "Fashion & apparel", emoji: "👕",
    packs: {}, cogsShare: 0.3, packShare: 0.03, markup: 3.3, gstIN: 5,
    formats: ["Tees & basics", "Co-ords", "Ethnic wear", "Activewear"],
    makerType: "Garment manufacturer (CMT or full-package)",
    tests: ["Fabric GSM & shrinkage", "Colour fastness", "Size-set approval"],
    regulatorsIN: ["Legal Metrology (packaged)", "Textile labelling (BIS where notified)"], regulatorsUS: ["FTC Textile & Care Labeling Rules"],
    amazonReferralIN: 0.17, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "weak",
    rawMaterials: ["Fabric", "Trims & labels", "Polybags & mailers"],
  },
  {
    slug: "footwear-accessories", name: "Footwear & accessories", emoji: "👟",
    packs: {}, cogsShare: 0.3, packShare: 0.05, markup: 3.2, gstIN: 5,
    formats: ["Sneakers", "Sandals", "Bags", "Belts & wallets"],
    makerType: "Footwear / leather goods manufacturer",
    tests: ["Sole bonding & flex", "Material composition", "BIS QCO compliance (footwear)"],
    regulatorsIN: ["BIS (Footwear QCOs)", "Legal Metrology"], regulatorsUS: ["CBP country-of-origin marking", "FTC"],
    amazonReferralIN: 0.15, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "weak",
    rawMaterials: ["Uppers & soles", "Hardware", "Boxes"],
  },
  {
    slug: "jewellery", name: "Jewellery", emoji: "💍",
    packs: {}, cogsShare: 0.35, packShare: 0.05, markup: 2.8, gstIN: 3,
    formats: ["Demi-fine (925 silver)", "Fashion jewellery", "Gold (hallmarked)"],
    makerType: "Jewellery manufacturer / karigar workshop",
    tests: ["Metal purity / BIS hallmarking (gold & silver)", "Plating thickness", "Nickel release (EU)"],
    regulatorsIN: ["BIS Hallmarking (HUID)", "Legal Metrology"], regulatorsUS: ["FTC Jewelry Guides"],
    amazonReferralIN: 0.12, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "weak",
    rawMaterials: ["Metal", "Stones", "Boxes & pouches"],
  },
  {
    slug: "baby-kids", name: "Baby & kids", emoji: "🧸",
    packs: {}, cogsShare: 0.22, packShare: 0.08, markup: 3.5, gstIN: 5,
    formats: ["Baby care (wipes, lotion)", "Toys", "Kids nutrition", "Apparel"],
    makerType: "Category-specific licensed manufacturer",
    tests: ["Toy safety (IS 9873 / BIS)", "Dermatological safety (for baby care)", "Microbiology"],
    regulatorsIN: ["BIS (Toys QCO)", "CDSCO (baby cosmetics)", "FSSAI (infant food — strict)", "Legal Metrology"], regulatorsUS: ["CPSC (CPSIA, ASTM F963)", "FDA"],
    amazonReferralIN: 0.1, shelfLifeMonths: 18, claimRisk: "high", quickCommerceFit: "ok",
    rawMaterials: ["Base materials", "Child-safe packaging"],
  },
  {
    slug: "pet-care", name: "Pet care", emoji: "🐾",
    packs: {}, cogsShare: 0.25, packShare: 0.07, markup: 3.2, gstIN: 18,
    formats: ["Treats", "Food", "Grooming", "Supplements"],
    makerType: "Pet food / pet care manufacturer",
    tests: ["Proximate analysis", "Microbiology", "Palatability trial"],
    regulatorsIN: ["BIS (pet food standards)", "Legal Metrology", "FSSAI does not cover pet food — check BIS"], regulatorsUS: ["FDA CVM + AAFCO state rules"],
    amazonReferralIN: 0.1, shelfLifeMonths: 12, claimRisk: "medium", quickCommerceFit: "ok",
    rawMaterials: ["Protein sources", "Pouches / jars"],
  },
  {
    slug: "home-kitchen", name: "Home & kitchen", emoji: "🍳",
    packs: {}, cogsShare: 0.3, packShare: 0.06, markup: 2.8, gstIN: 18,
    formats: ["Cookware", "Storage", "Decor", "Small tools"],
    makerType: "OEM manufacturer (domestic or import)",
    tests: ["Food-contact material safety", "Durability", "BIS QCO (where notified)"],
    regulatorsIN: ["BIS QCOs (e.g. stainless steel, pressure cookers)", "Legal Metrology"], regulatorsUS: ["FDA food-contact", "Prop 65 (CA)"],
    amazonReferralIN: 0.15, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "ok",
    rawMaterials: ["Materials", "Retail boxes"],
  },
  {
    slug: "electronics", name: "Electronics & gadgets", emoji: "🎧",
    packs: {}, cogsShare: 0.48, packShare: 0.04, markup: 1.9, gstIN: 18,
    formats: ["Audio", "Chargers & power", "Wearables", "Smart home"],
    makerType: "ODM/OEM electronics manufacturer",
    tests: ["BIS CRS registration testing", "Battery safety (IS 16046)", "EMC / RF (WPC ETA for wireless)"],
    regulatorsIN: ["BIS CRS", "WPC (ETA for wireless)", "E-waste EPR (CPCB)", "Legal Metrology"], regulatorsUS: ["FCC", "UL / battery shipping (UN38.3)"],
    amazonReferralIN: 0.09, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "ok",
    rawMaterials: ["PCBA", "Enclosure", "Battery", "Retail box"],
  },
  {
    slug: "sports-fitness", name: "Sports & fitness", emoji: "🏋️",
    packs: {}, cogsShare: 0.3, packShare: 0.05, markup: 3, gstIN: 5,
    formats: ["Equipment", "Accessories", "Activewear", "Recovery tools"],
    makerType: "Sports goods manufacturer",
    tests: ["Load / durability testing", "Material safety"],
    regulatorsIN: ["BIS (where notified)", "Legal Metrology"], regulatorsUS: ["CPSC"],
    amazonReferralIN: 0.12, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "weak",
    rawMaterials: ["Materials", "Boxes"],
  },
  {
    slug: "wellness-ayurveda", name: "Wellness, herbal & Ayurveda", emoji: "🌿",
    packs: { IN: "in-food-supplements" },
    cogsShare: 0.16, packShare: 0.07, markup: 4.8, gstIN: 5,
    formats: ["Churna / powder", "Tablets", "Oils", "Teas & infusions"],
    makerType: "AYUSH-licensed manufacturer (or FSSAI for nutraceutical route)",
    tests: ["Identity & assay", "Heavy metals", "Microbiology", "Aflatoxin"],
    regulatorsIN: ["Ministry of AYUSH (Drugs & Cosmetics Rules, Ayurveda)", "FSSAI (if sold as food/nutraceutical)", "Legal Metrology"], regulatorsUS: ["FDA (supplement route)", "FTC"],
    amazonReferralIN: 0.1, shelfLifeMonths: 24, claimRisk: "high", quickCommerceFit: "ok",
    rawMaterials: ["Herbs & extracts", "Base oils", "Jars / bottles"],
  },
  {
    slug: "alcohol-regulated", name: "Alcohol & regulated goods", emoji: "🍷",
    packs: {}, cogsShare: 0.25, packShare: 0.1, markup: 3, gstIN: 0,
    formats: ["Spirits", "Wine", "Beer", "RTD cocktails"],
    makerType: "Licensed distillery / brewery (contract)",
    tests: ["ABV verification", "State excise label approval"],
    regulatorsIN: ["State excise (each state separately — alcohol is outside GST)", "FSSAI (alcoholic beverages standards)", "Legal Metrology"], regulatorsUS: ["TTB (COLA label approval)", "State three-tier rules"],
    amazonReferralIN: 0, shelfLifeMonths: null, claimRisk: "high", quickCommerceFit: "weak",
    rawMaterials: ["Base spirit / malt", "Bottles & closures"],
  },
  {
    slug: "gifting-stationery", name: "Gifting & stationery", emoji: "🎁",
    packs: {}, cogsShare: 0.28, packShare: 0.08, markup: 3, gstIN: 5,
    formats: ["Notebooks & planners", "Gift boxes", "Desk accessories"],
    makerType: "Printer / converter",
    tests: ["Paper GSM", "Print proof approval"],
    regulatorsIN: ["Legal Metrology"], regulatorsUS: ["CPSC (if for children)"],
    amazonReferralIN: 0.1, shelfLifeMonths: null, claimRisk: "low", quickCommerceFit: "ok",
    rawMaterials: ["Paper & board", "Printing", "Boxes"],
  },
];

export type Country = {
  code: CountryCode;
  name: string;
  flag: string;
  currency: "INR" | "USD" | "GBP" | "AED" | "SGD" | "AUD" | "CAD" | "EUR";
  symbol: string;
  locale: string;
  taxName: string;
  /** Standard rate used when the category has no specific rate. */
  taxRate: number;
  /** Is shelf price shown inclusive of tax? (true for MRP in India, VAT countries) */
  taxInclusive: boolean;
  trademarkSearch: { name: string; url: string };
  marketplaces: string[];
  quickCommerce: string[];
  payments: string;
  /** Typical per-order D2C shipping cost (local currency). */
  shipPerOrder: number;
  /** Payment gateway fee share of order value. */
  pgFee: number;
  /** Fixed marketplace fulfilment + closing fee per unit (local currency). */
  marketplaceFixed: number;
  codCommon: boolean;
  retailMargin: number;
  distributorMargin: number;
};

export const COUNTRIES: Country[] = [
  {
    code: "IN", name: "India", flag: "🇮🇳", currency: "INR", symbol: "₹", locale: "en-IN",
    taxName: "GST", taxRate: 18, taxInclusive: true,
    trademarkSearch: { name: "IP India public search", url: "https://tmrsearch.ipindia.gov.in/tmrpublicsearch/" },
    marketplaces: ["Amazon.in", "Flipkart", "Nykaa (beauty/wellness)", "Meesho", "ONDC"],
    quickCommerce: ["Blinkit", "Zepto", "Swiggy Instamart", "BigBasket BB Now"],
    payments: "Razorpay / Cashfree (UPI, cards, COD via aggregator)",
    shipPerOrder: 70, pgFee: 0.02, marketplaceFixed: 85, codCommon: true, retailMargin: 0.2, distributorMargin: 0.08,
  },
  {
    code: "US", name: "United States", flag: "🇺🇸", currency: "USD", symbol: "$", locale: "en-US",
    taxName: "Sales tax", taxRate: 0, taxInclusive: false,
    trademarkSearch: { name: "USPTO trademark search", url: "https://tmsearch.uspto.gov/" },
    marketplaces: ["Amazon.com", "Walmart Marketplace", "Target Plus (invite)", "TikTok Shop"],
    quickCommerce: ["Instacart", "DoorDash (retail)", "Gopuff"],
    payments: "Shopify Payments / Stripe",
    shipPerOrder: 7, pgFee: 0.029, marketplaceFixed: 4.5, codCommon: false, retailMargin: 0.45, distributorMargin: 0.2,
  },
  {
    code: "GB", name: "United Kingdom", flag: "🇬🇧", currency: "GBP", symbol: "£", locale: "en-GB",
    taxName: "VAT", taxRate: 20, taxInclusive: true,
    trademarkSearch: { name: "UK IPO trade mark search", url: "https://trademarks.ipo.gov.uk/ipo-tmtext" },
    marketplaces: ["Amazon.co.uk", "eBay", "TikTok Shop", "Not On The High Street"],
    quickCommerce: ["Deliveroo Hop", "Getir (exiting)", "Uber Eats grocery"],
    payments: "Shopify Payments / Stripe",
    shipPerOrder: 4, pgFee: 0.019, marketplaceFixed: 3, codCommon: false, retailMargin: 0.4, distributorMargin: 0.18,
  },
  {
    code: "AE", name: "United Arab Emirates", flag: "🇦🇪", currency: "AED", symbol: "AED ", locale: "en-AE",
    taxName: "VAT", taxRate: 5, taxInclusive: true,
    trademarkSearch: { name: "WIPO Global Brand Database", url: "https://branddb.wipo.int/" },
    marketplaces: ["Amazon.ae", "Noon", "Namshi (fashion)"],
    quickCommerce: ["Talabat Mart", "Noon Minutes", "Careem Quik"],
    payments: "Stripe / Tabby / Tamara (BNPL); COD still common",
    shipPerOrder: 18, pgFee: 0.029, marketplaceFixed: 12, codCommon: true, retailMargin: 0.35, distributorMargin: 0.15,
  },
  {
    code: "SG", name: "Singapore", flag: "🇸🇬", currency: "SGD", symbol: "S$", locale: "en-SG",
    taxName: "GST", taxRate: 9, taxInclusive: true,
    trademarkSearch: { name: "IPOS IP2SG search", url: "https://www.ip2.sg/" },
    marketplaces: ["Shopee", "Lazada", "Amazon.sg"],
    quickCommerce: ["GrabMart", "foodpanda pandamart"],
    payments: "Stripe / PayNow",
    shipPerOrder: 6, pgFee: 0.034, marketplaceFixed: 3, codCommon: false, retailMargin: 0.35, distributorMargin: 0.15,
  },
  {
    code: "AU", name: "Australia", flag: "🇦🇺", currency: "AUD", symbol: "A$", locale: "en-AU",
    taxName: "GST", taxRate: 10, taxInclusive: true,
    trademarkSearch: { name: "IP Australia search", url: "https://search.ipaustralia.gov.au/trademarks/search/quick" },
    marketplaces: ["Amazon.com.au", "Catch", "eBay AU"],
    quickCommerce: ["Uber Eats grocery", "DoorDash"],
    payments: "Shopify Payments / Stripe / Afterpay",
    shipPerOrder: 11, pgFee: 0.0175, marketplaceFixed: 6, codCommon: false, retailMargin: 0.4, distributorMargin: 0.18,
  },
  {
    code: "CA", name: "Canada", flag: "🇨🇦", currency: "CAD", symbol: "C$", locale: "en-CA",
    taxName: "GST/HST", taxRate: 0, taxInclusive: false,
    trademarkSearch: { name: "CIPO trademark search", url: "https://ised-isde.canada.ca/cipo/trademark-search/srch" },
    marketplaces: ["Amazon.ca", "Walmart.ca"],
    quickCommerce: ["Instacart", "Uber Eats"],
    payments: "Shopify Payments / Stripe",
    shipPerOrder: 12, pgFee: 0.029, marketplaceFixed: 6, codCommon: false, retailMargin: 0.4, distributorMargin: 0.2,
  },
  {
    code: "DE", name: "Germany / EU", flag: "🇩🇪", currency: "EUR", symbol: "€", locale: "de-DE",
    taxName: "VAT", taxRate: 19, taxInclusive: true,
    trademarkSearch: { name: "EUIPO eSearch", url: "https://euipo.europa.eu/eSearch/" },
    marketplaces: ["Amazon.de", "Zalando (fashion)", "Otto", "bol (NL/BE)"],
    quickCommerce: ["Flink", "Wolt Market"],
    payments: "Stripe / Klarna / PayPal",
    shipPerOrder: 5, pgFee: 0.019, marketplaceFixed: 3.5, codCommon: false, retailMargin: 0.4, distributorMargin: 0.18,
  },
  {
    code: "OTHER", name: "Somewhere else", flag: "🌍", currency: "USD", symbol: "$", locale: "en-US",
    taxName: "Sales tax / VAT", taxRate: 0, taxInclusive: false,
    trademarkSearch: { name: "WIPO Global Brand Database", url: "https://branddb.wipo.int/" },
    marketplaces: ["Amazon (local storefront)", "Regional marketplaces"],
    quickCommerce: ["Local quick-commerce apps"],
    payments: "Stripe / local PSP",
    shipPerOrder: 8, pgFee: 0.03, marketplaceFixed: 5, codCommon: false, retailMargin: 0.4, distributorMargin: 0.18,
  },
];

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug) ?? CATEGORIES[0];
export const countryByCode = (code: string) => COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[COUNTRIES.length - 1];

/** Tax rate actually used for a (country, category) pair. */
export function taxRateFor(country: Country, category: Category): number {
  if (country.code === "IN") return category.gstIN;
  if (country.code === "DE" && (category.slug === "food-beverage" || category.slug === "supplements")) return 7;
  if (country.code === "GB" && category.slug === "food-beverage") return 0;
  return country.taxRate;
}

export function formatMoney(n: number, country: Country, decimals?: number): string {
  const d = decimals ?? (country.currency === "INR" ? 0 : 2);
  const v = Number.isFinite(n) ? n : 0;
  const s = Math.abs(v).toLocaleString(country.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${v < 0 ? "−" : ""}${country.symbol}${s}`;
}

/** Default MRP / budget when the founder leaves them blank. */
export function defaultPrice(country: Country, category: Category): number {
  const usdish: Record<CategorySlug, number> = {
    "food-beverage": 6, supplements: 30, beauty: 24, "home-care": 9, fashion: 35, "footwear-accessories": 60,
    jewellery: 45, "baby-kids": 18, "pet-care": 15, "home-kitchen": 28, electronics: 40, "sports-fitness": 30,
    "wellness-ayurveda": 18, "alcohol-regulated": 30, "gifting-stationery": 18,
  };
  const inr: Record<CategorySlug, number> = {
    "food-beverage": 299, supplements: 999, beauty: 699, "home-care": 349, fashion: 999, "footwear-accessories": 1999,
    jewellery: 1499, "baby-kids": 599, "pet-care": 499, "home-kitchen": 899, electronics: 1499, "sports-fitness": 999,
    "wellness-ayurveda": 549, "alcohol-regulated": 1500, "gifting-stationery": 499,
  };
  if (country.currency === "INR") return inr[category.slug];
  const fx: Record<string, number> = { USD: 1, GBP: 0.8, AED: 3.67, SGD: 1.35, AUD: 1.5, CAD: 1.37, EUR: 0.92 };
  return Math.round(usdish[category.slug] * (fx[country.currency] ?? 1));
}

export function defaultBudget(country: Country): number {
  return country.currency === "INR" ? 500000 : country.currency === "AED" ? 25000 : 7500;
}
