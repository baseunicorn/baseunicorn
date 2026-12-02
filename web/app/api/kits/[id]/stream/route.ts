import { generateKit } from "@/lib/kit/generate";
import { enqueueKit, queueEnabled } from "@/lib/queue";
import { runKit } from "@/lib/run-kit";
import type { KitSection } from "@/lib/schemas";
import { claimForGeneration, getKit } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

/** Server-sent events: one `section` event per kit section, then `done`. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit) return new Response("Kit not found", { status: 404 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sent = new Set<string>();
      const send = (event: string, data: unknown) => controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const sendSection = (s: KitSection) => {
        if (sent.has(s.key)) return;
        sent.add(s.key);
        send("section", s);
      };
      try {
        if (kit.stateless) {
          for await (const s of generateKit(kit.input, { useAI: false })) sendSection(s);
          send("done", { status: "complete" });
        } else if (kit.status === "complete" || kit.status === "failed") {
          kit.sections.forEach(sendSection);
          send("done", { status: kit.status });
        } else if (!queueEnabled() && (await claimForGeneration(kit.id))) {
          kit.sections.forEach(sendSection);
          await runKit(kit, sendSection);
          send("done", { status: "complete" });
        } else {
          if (queueEnabled() && kit.status === "queued") await enqueueKit(kit.id);
          // Someone else (worker or another request) is generating: poll the database.
          const deadline = Date.now() + 85_000;
          while (Date.now() < deadline) {
            const fresh = await getKit(kit.id);
            fresh?.sections.forEach(sendSection);
            if (fresh && (fresh.status === "complete" || fresh.status === "failed")) {
              send("done", { status: fresh.status });
              break;
            }
            await new Promise((r) => setTimeout(r, 800));
          }
          if (Date.now() >= deadline) send("done", { status: "timeout" });
        }
      } catch (err) {
        send("error", { message: err instanceof Error ? err.message : "Generation failed" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-accel-buffering": "no" },
  });
}
