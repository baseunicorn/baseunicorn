import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@baseunicorn/core/db";
import { ago, Empty, Section, Status, Table, usd } from "@/components/cockpit/ui";
import { pageAccess } from "@/lib/cockpit";

export const metadata: Metadata = { title: "Runs" };
export const dynamic = "force-dynamic";

export default async function Runs({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await pageAccess(id);
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const [runs, month] = await Promise.all([
    db().run.findMany({ where: { task: { brandId: id } }, orderBy: { startedAt: "desc" }, take: 100, include: { agent: { select: { slug: true } }, task: { select: { id: true, title: true } } } }),
    db().run.aggregate({ where: { task: { brandId: id }, startedAt: { gte: monthStart } }, _sum: { costMicroUsd: true, inputTokens: true, outputTokens: true }, _count: true }),
  ]);
  return (
    <Section title="Runs" aside={<span className="label text-xs text-ink/60">This month: {month._count} runs · {usd(month._sum.costMicroUsd ?? 0)} AI cost</span>}>
      {runs.length === 0 ? (
        <Empty>No runs yet. Every agent run is kept here with its full transcript, tokens and cost.</Empty>
      ) : (
        <Table head={["Started", "Agent", "Task", "Steps", "Tokens in/out", "Cost", "Status"]}>
          {runs.map((r) => (
            <tr key={r.id}>
              <td className="label whitespace-nowrap text-xs"><Link href={`/app/brand/${id}/runs/${r.id}`} className="hover:underline">{ago(r.startedAt)}</Link></td>
              <td className="label text-xs">{r.agent.slug}</td>
              <td className="max-w-[360px]"><Link href={`/app/brand/${id}/runs/${r.id}`} className="text-ink hover:underline">{r.task.title}</Link></td>
              <td className="label text-xs">{r.steps}</td>
              <td className="label whitespace-nowrap text-xs">{r.inputTokens.toLocaleString()} / {r.outputTokens.toLocaleString()}</td>
              <td className="label text-xs">{usd(r.costMicroUsd)}</td>
              <td><Status s={r.status} /></td>
            </tr>
          ))}
        </Table>
      )}
    </Section>
  );
}
