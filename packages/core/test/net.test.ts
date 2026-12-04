import { describe, expect, it } from "vitest";
import { assertPublicUrl, BlockedUrlError, isPrivateAddress, publicFetch } from "../src/net";

const dns = (map: Record<string, string[]>) => async (host: string) => {
  if (!map[host]) throw new Error("ENOTFOUND");
  return map[host];
};

describe("server-side request forgery guard", () => {
  it("knows private, loopback, link-local and mapped addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.5", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "not-an-ip"])
      expect(isPrivateAddress(ip), ip).toBe(true);
    for (const ip of ["8.8.8.8", "172.32.0.1", "23.227.38.65", "2606:4700::1111"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });

  it("refuses a public-looking name that resolves inside the network (e.g. a self-host container)", async () => {
    const resolve = dns({ "shop.example.com": ["23.227.38.65"], "db.example.com": ["172.18.0.2"], db: ["172.18.0.2"] });
    await expect(assertPublicUrl("https://shop.example.com/products/x", resolve)).resolves.toBeInstanceOf(URL);
    await expect(assertPublicUrl("https://db.example.com", resolve)).rejects.toThrow(BlockedUrlError);
    await expect(assertPublicUrl("http://db:5432", resolve)).rejects.toThrow(BlockedUrlError);
    await expect(assertPublicUrl("http://[::1]:3000", resolve)).rejects.toThrow(BlockedUrlError);
    await expect(assertPublicUrl("file:///etc/passwd", resolve)).rejects.toThrow(BlockedUrlError);
    await expect(assertPublicUrl("https://nowhere.example", resolve)).rejects.toThrow(BlockedUrlError);
  });

  it("checks every redirect hop, not just the first URL", async () => {
    const resolve = dns({ "shop.example.com": ["23.227.38.65"], "cdn.example.com": ["23.227.38.66"] });
    const hops: string[] = [];
    const fake = async (url: string) => {
      hops.push(url);
      if (url.startsWith("https://shop.example.com/a")) return new Response(null, { status: 302, headers: { location: "https://cdn.example.com/b" } });
      if (url.startsWith("https://shop.example.com/evil")) return new Response(null, { status: 301, headers: { location: "http://169.254.169.254/latest/meta-data" } });
      return new Response("ok");
    };
    const f = publicFetch({ resolve, fetch: fake });
    expect(await (await f("https://shop.example.com/a")).text()).toBe("ok");
    expect(hops).toEqual(["https://shop.example.com/a", "https://cdn.example.com/b"]);
    await expect(f("https://shop.example.com/evil")).rejects.toThrow(BlockedUrlError);
    expect(hops).not.toContain("http://169.254.169.254/latest/meta-data");
  });
});
