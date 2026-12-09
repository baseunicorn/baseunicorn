/** W01 dashboard card: the latest morning brief exactly as it was sent. */
import { db } from "@baseunicorn/core/db";
import { ago, Empty } from "@/components/cockpit/ui";
import type { CardProps } from "./types";

type BriefOutput = { lines?: string[]; todaySource?: string };

export async function BriefCard({ brandId, timezone, workflowKey }: CardProps) {
  const run = await db().workflowRun.findFirst({ where: { brandId, workflowKey, state: { in: ["succeeded", "waiting_for_human", "running"] } }, orderBy: { startedAt: "desc" } });
  const out = ((run?.steps as { key: string; output?: BriefOutput }[] | undefined) ?? []).find((s) => s.key === "write_brief")?.output;
  if (!run || !out?.lines) return <Empty>The first brief goes out at 08:00 ({timezone}) on WhatsApp, or by email until you connect WhatsApp.</Empty>;
  return (
    <div className="border border-line bg-white p-6">
      <ul className="grid gap-2 text-[15px] leading-[1.6] text-ink">
        {out.lines.map((l, i) => (
          <li key={i} className={l.startsWith("Today:") ? "font-semibold" : undefined}>{l}</li>
        ))}
      </ul>
      <p className="label mt-4 text-xs text-ink/50">
        {run.state === "waiting_for_human" ? "Held for your quiet hours" : run.state === "succeeded" ? "Sent" : "Sending"} · {ago(run.startedAt)}
        {out.todaySource === "fallback" ? " · today line written by rule" : ""}
      </p>
    </div>
  );
}
