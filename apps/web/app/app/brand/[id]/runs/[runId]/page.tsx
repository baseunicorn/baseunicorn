import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@baseunicorn/core/db";
import { ago, Section, Status, usd } from "@/components/cockpit/ui";
import { pageAccess } from "@/lib/cockpit";

export const metadata: Metadata = { title: "Run" };
export const dynamic = "force-dynamic";

type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown; tool_use_id?: string; content?: unknown; is_error?: boolean };
type Message = { role: "user" | "assistant"; content: string | Block[] };

const asText = (c: unknown) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((b: Block) => b.text ?? "").join("\n") : JSON.stringify(c));
const pretty = (s: string) => {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};

/** The full transcript of one agent run: what it was asked, what it said, every tool call and result. */
export default async function RunPage({ params }: { params: Promise<{ id: string; runId: string }> }) {
  const { id, runId } = await params;
  await pageAccess(id);
  const run = await db().run.findFirst({ where: { id: runId, task: { brandId: id } }, include: { agent: { select: { slug: true, title: true } }, task: { select: { id: true, title: true } }, approvals: true } });
  if (!run) notFound();
  const messages = (Array.isArray(run.messages) ? run.messages : []) as unknown as Message[];
  const decided = new Map(run.approvals.map((a) => [a.toolUseId, a]));
  return (
    <div>
      <Link href={`/app/brand/${id}/runs`} className="label text-xs text-ink/60 hover:text-ink">← runs</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="display text-[26px] leading-tight text-ink">{run.agent.title}</h2>
          <Link href={`/app/brand/${id}/tasks/${run.task.id}`} className="text-sm text-ink/70 hover:underline">{run.task.title}</Link>
        </div>
        <div className="text-right">
          <Status s={run.status} />
          <p className="label mt-2 text-xs text-ink/55">
            {ago(run.startedAt)} · {run.steps} steps · {run.inputTokens.toLocaleString()} in / {run.outputTokens.toLocaleString()} out
            {run.cacheReadTokens ? ` · ${run.cacheReadTokens.toLocaleString()} cached` : ""} · {usd(run.costMicroUsd)}
          </p>
        </div>
      </div>
      {run.error && <p className="mt-4 bg-rose-soft px-4 py-3 text-sm text-rose">{run.error}</p>}
      <Section title="Transcript">
        <ol className="grid gap-3">
          {messages.map((m, i) => {
            const blocks: Block[] = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
            return (
              <li key={i} className={`border border-line ${m.role === "assistant" ? "bg-white" : "bg-paper-2"}`}>
                <p className="label border-b border-line px-4 py-2 text-xs uppercase text-ink/45">{m.role === "assistant" ? run.agent.slug : i === 0 ? "task" : "tool results"}</p>
                <div className="grid gap-3 p-4">
                  {blocks.map((b, j) => {
                    if (b.type === "text") return <div key={j} className="whitespace-pre-wrap text-sm text-ink">{b.text}</div>;
                    if (b.type === "tool_use") {
                      const a = b.id ? decided.get(b.id) : undefined;
                      return (
                        <details key={j} className="border border-line bg-paper-2" open={Boolean(a)}>
                          <summary className="label cursor-pointer px-3 py-2 text-xs">
                            → {b.name}
                            {a && <span className="ml-2"><Status s={a.status} />{a.note ? ` “${a.note}”` : ""}</span>}
                          </summary>
                          <pre className="overflow-x-auto px-3 pb-3 text-xs">{JSON.stringify(b.input, null, 2)}</pre>
                        </details>
                      );
                    }
                    if (b.type === "tool_result") {
                      const text = asText(b.content);
                      return (
                        <details key={j} className={`border ${b.is_error ? "border-rose bg-rose-soft" : "border-line bg-white"}`}>
                          <summary className="label cursor-pointer px-3 py-2 text-xs">← result{b.is_error ? " (error)" : ""} · {text.length.toLocaleString()} chars</summary>
                          <pre className="max-h-[420px] overflow-auto px-3 pb-3 text-xs">{pretty(text).slice(0, 20_000)}</pre>
                        </details>
                      );
                    }
                    return null;
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      </Section>
    </div>
  );
}
