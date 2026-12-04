/** Server-side helpers for the cockpit screens: access checks and the compiled content (bundled, no file reads). */
import { notFound, redirect } from "next/navigation";
import compiled from "@baseunicorn/core/generated/content.json";
import { brandAccess, type Role } from "@baseunicorn/core/brand";
import { contentFrom } from "@baseunicorn/core/content";
import { CompiledContent } from "@baseunicorn/core/content/schema";
import { currentUserId } from "@/lib/auth";

let parsed: ReturnType<typeof contentFrom> | null = null;
/** company/ as compiled into packages/core/generated/content.json at build time. */
export const webContent = () => (parsed ??= contentFrom(() => CompiledContent.parse(compiled)));

/** For pages: the brand and the viewer's role, or redirect/404. */
export async function pageAccess(brandId: string) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const a = await brandAccess(brandId, userId);
  if (!a) notFound();
  return { ...a, userId };
}

/** For server actions: throws unless the caller has at least `min` on the brand. */
export async function actionAccess(brandId: string, min: Role) {
  const userId = await currentUserId();
  if (!userId) throw new Error("Sign in first");
  const a = await brandAccess(brandId, userId, min);
  if (!a) throw new Error(min === "member" ? "You don't have access to this brand" : "Only the brand's owner or an admin can do that");
  return { ...a, userId };
}

export const canManage = (role: Role) => role === "owner" || role === "admin";
