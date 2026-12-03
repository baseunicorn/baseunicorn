import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { KitView } from "@/components/kit-view";
import { authEnabled, currentUserId } from "@/lib/auth";
import { hasAI } from "@baseunicorn/core/kit/ai";
import { SECTION_META, sectionOrder } from "@baseunicorn/core/kit/generate";
import { getKit } from "@baseunicorn/core/kit/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const kit = await getKit(id).catch(() => null);
  if (!kit) return { title: "Brand kit" };
  return { title: `${kit.title} — brand kit`, description: `A BaseUnicorn brand kit: names, positioning, cost-to-MRP, compliance, suppliers, channels and a 30-day launch plan for “${kit.title}”.` };
}

export default async function KitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit) notFound();
  const userId = await currentUserId();
  const order = sectionOrder(kit.input).map((key) => ({ key, ...SECTION_META[key] }));
  return (
    <>
      <main className="flex-1">
        <KitView
          header={<Header tone="blue" />}
          id={kit.stateless ? kit.id : kit.shareSlug}
          title={kit.title}
          input={kit.input}
          initial={kit.sections}
          initialStatus={kit.status}
          order={order}
          stateless={kit.stateless}
          authEnabled={authEnabled()}
          signedIn={Boolean(userId)}
          ownedByOther={Boolean(kit.userId && userId && kit.userId !== userId)}
          aiEnabled={hasAI()}
        />
      </main>
      <Footer />
    </>
  );
}
