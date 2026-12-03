import { generateKit, kitMarkdown } from "@baseunicorn/core/kit/generate";
import type { KitSection } from "@baseunicorn/core/schemas";
import { getKit } from "@baseunicorn/core/kit/store";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit) return new Response("Kit not found", { status: 404 });
  let sections: KitSection[] = kit.sections;
  if (kit.stateless || !sections.length) {
    sections = [];
    for await (const s of generateKit(kit.input, { useAI: false })) sections.push(s);
  }
  const md = kitMarkdown(kit.title, kit.input, sections);
  const name = kit.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "brand-kit";
  return new Response(md, { headers: { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="${name}-brand-kit.md"` } });
}
