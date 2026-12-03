import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { claimKit, getKit } from "@baseunicorn/core/kit/store";

export const dynamic = "force-dynamic";

/** Post-sign-in landing: attach the anonymous kit to the new account, then return to it. */
export default async function Claim({ searchParams }: { searchParams: Promise<{ kit?: string }> }) {
  const { kit: kitId } = await searchParams;
  const userId = await currentUserId();
  if (!userId) redirect(`/login${kitId ? `?kit=${encodeURIComponent(kitId)}` : ""}`);
  if (!kitId) redirect("/app");
  const kit = await getKit(kitId);
  if (kit && !kit.stateless && !kit.userId) await claimKit(kit.id, userId);
  redirect(kit ? `/kit/${kit.stateless ? kit.id : kit.shareSlug}` : "/app");
}
