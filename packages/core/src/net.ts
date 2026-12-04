/**
 * Fetching URLs that a visitor typed (store audit, store reader). Stops server-side request forgery: every hop, the
 * first and each redirect, must be http(s) to a host that resolves only to public addresses. On self-host this keeps
 * a visitor from reaching the database or other containers by name; on any host it keeps them off cloud metadata
 * endpoints and loopback.
 *
 * Known limit: the address is checked, then fetch resolves the name again, so a DNS-rebinding attacker with a very
 * short TTL could still race it. Run self-host behind a firewall that blocks egress to private ranges as well.
 */
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export class BlockedUrlError extends Error {}

const V4_BLOCKED: [number, number][] = [
  [0x00000000, 8], // 0.0.0.0/8 "this network"
  [0x0a000000, 8], // 10/8 private
  [0x64400000, 10], // 100.64/10 carrier-grade NAT
  [0x7f000000, 8], // 127/8 loopback
  [0xa9fe0000, 16], // 169.254/16 link-local (cloud metadata)
  [0xac100000, 12], // 172.16/12 private
  [0xc0000000, 24], // 192.0.0/24 protocol assignments
  [0xc0a80000, 16], // 192.168/16 private
  [0xc6120000, 15], // 198.18/15 benchmarking
  [0xe0000000, 3], // 224/3 multicast + reserved + broadcast
];

const v4ToInt = (ip: string) => ip.split(".").reduce((n, p) => (n << 8) + Number(p), 0) >>> 0;

/** True for loopback, private, link-local, CGNAT, multicast and other non-public addresses (v4 and v6). */
export function isPrivateAddress(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) {
    const n = v4ToInt(ip);
    return V4_BLOCKED.some(([base, bits]) => (n & (bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0)) >>> 0 === base);
  }
  if (kind === 6) {
    const a = ip.toLowerCase();
    const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    if (a === "::" || a === "::1") return true;
    return /^(f[cd]|fe[89ab]|ff)/.test(a); // fc00::/7 unique-local, fe80::/10 link-local, ff00::/8 multicast
  }
  return true; // not an address at all: refuse
}

export type Resolve = (host: string) => Promise<string[]>;
const dnsResolve: Resolve = async (host) => (await lookup(host, { all: true, verbatim: true })).map((r) => r.address);

/** Throws BlockedUrlError unless the URL is http(s) to a host whose every address is public. */
export async function assertPublicUrl(raw: string | URL, resolve: Resolve = dnsResolve): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedUrlError("Only http and https addresses can be read");
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new BlockedUrlError("That address can't be read");
  let addresses: string[];
  try {
    addresses = isIP(host) ? [host] : await resolve(host);
  } catch {
    throw new BlockedUrlError("That address doesn't resolve");
  }
  if (!addresses.length || addresses.some(isPrivateAddress)) throw new BlockedUrlError("That address can't be read");
  return url;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/** A fetch that checks every hop with assertPublicUrl and follows at most `maxRedirects` redirects itself. */
export function publicFetch(opts: { resolve?: Resolve; fetch?: FetchFn; maxRedirects?: number } = {}): FetchFn {
  const f = opts.fetch ?? fetch;
  const max = opts.maxRedirects ?? 5;
  return async (input, init = {}) => {
    let url = await assertPublicUrl(input, opts.resolve);
    for (let hop = 0; ; hop++) {
      const res = await f(url.toString(), { ...init, redirect: "manual" });
      const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!loc) return res;
      if (hop >= max) throw new BlockedUrlError("Too many redirects");
      url = await assertPublicUrl(new URL(loc, url), opts.resolve);
    }
  };
}
