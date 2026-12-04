import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** /sitemap.xml: the main public pages. Free-tool pages live in /tools/sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [["/", 1], ["/workflows", 0.9], ["/leak-check", 0.9], ["/pricing", 0.7], ["/trust", 0.6], ["/oss", 0.6], ["/start", 0.6], ["/start/brand", 0.6], ["/start/idea", 0.6]];
  return pages.map(([p, priority]) => ({ url: `${SITE.url}${p}`, changeFrequency: "weekly", priority }));
}
