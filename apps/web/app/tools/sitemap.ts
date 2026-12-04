import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/components/free/tool-page";

/** /tools/sitemap.xml: the free-tool SEO pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/tools", ...TOOLS.map((t) => t.href), "/tools/trademark-check"];
  return paths.map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "monthly", priority: p === "/audit" ? 0.9 : 0.7 }));
}
