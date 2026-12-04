"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { personalWorkspace } from "@baseunicorn/core/brand";
import { CockpitError, createBrand } from "@baseunicorn/engine/cockpit";
import { currentUserId } from "@/lib/auth";

const NewBrand = z.object({ name: z.string().trim().min(2).max(80), country: z.string().length(2), category: z.string().min(2) });

/** New brand without a kit: straight into its cockpit (connect Shopify or load demo data, then hire). */
export async function newBrand(form: FormData) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const p = NewBrand.safeParse({ name: form.get("name"), country: form.get("country"), category: form.get("category") });
  if (!p.success) redirect(`/app?msg=${encodeURIComponent("Give the brand a name (2+ characters).")}`);
  const ws = await personalWorkspace(userId);
  let id: string;
  try {
    id = (await createBrand(ws.id, p.data)).id;
  } catch (e) {
    if (e instanceof CockpitError) redirect(`/app?msg=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/app/brand/${id}`);
}
