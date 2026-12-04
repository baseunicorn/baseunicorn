/**
 * Domain check over RDAP (ARCHITECTURE §5): .com, the country TLD and 2 alternates, cached 24 h.
 * We read the IANA RDAP bootstrap (the same file rdap.org redirects from) to find each TLD's registry server and
 * ask it directly; if the bootstrap can't be read we fall back to rdap.org. A 404 means "available" only when the
 * registry itself answered: rdap.org also answers 404 for TLDs with no RDAP service (.de, .ae, .us), and that is
 * "unknown", not "available".
 */
import type { CountryCode } from "../schemas";
import type { DomainCheck, DomainInput, DomainOutput } from "./schemas";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";

export interface Cache {
  get(key: string): Promise<unknown | undefined>;
  set(key: string, value: unknown, ttlMs: number): Promise<void>;
}
/** Per-process cache. The web app swaps in a Postgres-backed one so every server shares it. */
export function memoryCache(): Cache {
  const m = new Map<string, { v: unknown; until: number }>();
  return {
    async get(k) {
      const hit = m.get(k);
      if (!hit) return undefined;
      if (hit.until < Date.now()) return void m.delete(k);
      return hit.v;
    },
    async set(k, v, ttl) {
      if (m.size > 5000) m.clear();
      m.set(k, { v, until: Date.now() + ttl });
    },
  };
}

export const COUNTRY_TLD: Record<CountryCode, string> = { IN: "in", US: "us", GB: "co.uk", AE: "ae", SG: "sg", AU: "com.au", CA: "ca", DE: "de", OTHER: "io" };
/** Where to check by hand when the registry has no RDAP. */
const MANUAL: Record<string, string> = {
  de: "https://www.denic.de/en/whois-service/", ae: "https://www.aeda.ae/whois", us: "https://www.about.us/", io: "https://lookup.icann.org/en/lookup",
};

export const domainSlug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

export function candidateDomains(name: string, country: CountryCode): { domain: string; kind: DomainCheck["kind"] }[] {
  const s = domainSlug(name);
  return [
    { domain: `${s}.com`, kind: "com" },
    { domain: `${s}.${COUNTRY_TLD[country]}`, kind: "country" },
    { domain: `get${s}.com`, kind: "alternate" },
    { domain: `${s}.shop`, kind: "alternate" },
  ];
}

type Bootstrap = { services: [string[], string[]][] };
/** TLD → RDAP base URL. The last label decides (co.uk → uk). */
export function serverFor(bootstrap: Bootstrap, domain: string): string | null {
  const tld = domain.split(".").pop()!.toLowerCase();
  for (const [tlds, urls] of bootstrap.services) if (tlds.includes(tld)) return urls.find((u) => u.startsWith("https://")) ?? urls[0] ?? null;
  return null;
}

type Vcard = [string, unknown, string, unknown][];
type RdapDomain = { objectClassName?: string; events?: { eventAction: string; eventDate: string }[]; entities?: { roles?: string[]; vcardArray?: [string, Vcard] }[] };

export type RdapAnswer = { status: DomainCheck["status"]; note: string; registeredOn: string | null; registrar: string | null };

/** Pure: turn one RDAP HTTP answer into a status. `fromRegistry` = the registry's own server answered (not rdap.org). */
export function parseRdap(httpStatus: number, body: unknown, fromRegistry: boolean): RdapAnswer {
  const none = { registeredOn: null, registrar: null };
  if (httpStatus === 404)
    return fromRegistry ? { status: "available", note: "Not registered (the registry has no record).", ...none } : { status: "unknown", note: "This registry has no public RDAP service. Check it by hand.", ...none };
  if (httpStatus === 429) return { status: "unknown", note: "The registry is rate-limiting lookups. Try again in a minute.", ...none };
  if (httpStatus >= 200 && httpStatus < 300) {
    const d = (body ?? {}) as RdapDomain;
    if (d.objectClassName && d.objectClassName !== "domain") return { status: "unknown", note: "Unexpected answer from the registry.", ...none };
    const reg = d.events?.find((e) => e.eventAction === "registration")?.eventDate ?? null;
    const registrarEntity = d.entities?.find((e) => e.roles?.includes("registrar"));
    const fn = registrarEntity?.vcardArray?.[1]?.find((f) => f[0] === "fn")?.[3];
    return { status: "taken", note: reg ? `Registered since ${reg.slice(0, 10)}.` : "Registered.", registeredOn: reg ? reg.slice(0, 10) : null, registrar: typeof fn === "string" ? fn : null };
  }
  return { status: "unknown", note: `The registry answered ${httpStatus}. Check it by hand.`, ...none };
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

async function timed(fetcher: Fetcher, url: string, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetcher(url, { signal: ctrl.signal, redirect: "follow", headers: { accept: "application/rdap+json, application/json" } });
  } finally {
    clearTimeout(t);
  }
}

async function bootstrap(fetcher: Fetcher, cache: Cache): Promise<Bootstrap | null> {
  const hit = (await cache.get("rdap:bootstrap")) as Bootstrap | undefined;
  if (hit) return hit;
  try {
    const r = await timed(fetcher, BOOTSTRAP_URL, 2500);
    if (!r.ok) return null;
    const b = (await r.json()) as Bootstrap;
    if (!Array.isArray(b.services)) return null;
    await cache.set("rdap:bootstrap", b, DAY_MS);
    return b;
  } catch {
    return null;
  }
}

export async function lookupDomain(domain: string, kind: DomainCheck["kind"], deps: { fetcher: Fetcher; cache: Cache; bootstrap: Bootstrap | null }): Promise<DomainCheck> {
  const checkUrl = MANUAL[domain.split(".").pop()!] ? `${MANUAL[domain.split(".").pop()!]}` : `https://lookup.icann.org/en/lookup?name=${domain}`;
  const key = `rdap:${domain}`;
  const hit = (await deps.cache.get(key)) as RdapAnswer | undefined;
  if (hit) return { domain, kind, ...hit, checkUrl, cached: true };
  let answer: RdapAnswer;
  const server = deps.bootstrap ? serverFor(deps.bootstrap, domain) : null;
  if (deps.bootstrap && !server) answer = parseRdap(404, null, false);
  else {
    const url = server ? `${server.replace(/\/?$/, "/")}domain/${domain}` : `https://rdap.org/domain/${domain}`;
    try {
      const r = await timed(deps.fetcher, url, 3500);
      const fromRegistry = Boolean(server) || (r.url ? new URL(r.url).hostname !== "rdap.org" : false);
      const body = r.status >= 200 && r.status < 300 ? await r.json().catch(() => null) : null;
      answer = parseRdap(r.status, body, fromRegistry);
    } catch {
      answer = { status: "unknown", note: "The registry didn't answer in time. Check it by hand.", registeredOn: null, registrar: null };
    }
  }
  // Only definite answers are cached for 24 h; "unknown" is retried on the next request.
  if (answer.status !== "unknown" || !server) await deps.cache.set(key, answer, answer.status === "unknown" ? 60 * 60 * 1000 : DAY_MS);
  return { domain, kind, ...answer, checkUrl, cached: false };
}

export async function runDomain(input: DomainInput, deps: { fetcher?: Fetcher; cache: Cache }): Promise<DomainOutput> {
  const fetcher = deps.fetcher ?? fetch;
  const boot = await bootstrap(fetcher, deps.cache);
  const checks = await Promise.all(candidateDomains(input.name, input.country).map((c) => lookupDomain(c.domain, c.kind, { fetcher, cache: deps.cache, bootstrap: boot })));
  return { name: input.name, checks };
}
