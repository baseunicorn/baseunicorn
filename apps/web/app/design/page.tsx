import type { Metadata } from "next";
import { Approvals } from "@/components/kit/approvals";
import { Estimate } from "@/components/kit/estimate";
import { Phone } from "@/components/kit/phone";
import { TabsScene } from "@/components/kit/tabs-scene";
import { Trace } from "@/components/kit/trace";
import { StatusTag } from "@/components/status";
import { traceOf } from "@/lib/availability";
import { WORKFLOWS } from "@/lib/workflow-copy";

/** Kit preview for design review. Not linked, not indexed. */
export const metadata: Metadata = { title: "Design kit", robots: { index: false, follow: false } };

export default function DesignPage() {
  const cod = WORKFLOWS.find((w) => w.key === "orders.cod-risk")!;
  return (
    <main className="wrap flex-1 space-y-20 py-16">
      <h1 className="display text-[40px] tracking-[-0.045em]">Design kit</h1>
      <Item name="Status tags">
        <div className="flex flex-wrap gap-3">{(["live", "early", "building", "soon"] as const).map((s) => <StatusTag key={s} s={s} />)}</div>
        <div className="mt-4 flex flex-wrap gap-3 bg-blue p-4">{(["live", "early", "building", "soon"] as const).map((s) => <StatusTag key={s} s={s} tone="blue" />)}</div>
      </Item>
      <Item name="Phone"><div className="bg-blue p-10"><Phone /></div></Item>
      <Item name="TabsScene"><TabsScene /></Item>
      <Item name="Approvals"><div className="max-w-[820px]"><Approvals /></div></Item>
      <Item name="Estimate"><Estimate value="₹38,200" label="Yesterday's profit after ads" reason="Packaging cost is missing for 2 SKUs." /></Item>
      <Item name="Trace (COD risk check)"><div className="max-w-[520px]"><Trace rows={traceOf(cod.def.steps, cod.steps)} /></div></Item>
    </main>
  );
}

function Item({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="mb-4 label text-sm text-ink/70">{name}</p>
      {children}
    </section>
  );
}
