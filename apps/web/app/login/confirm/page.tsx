import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { PageHero, Shell } from "@/components/page-shell";
import { requestOrigin, safeCallback } from "@/lib/signin-link";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Landing page for the sign-in email. Shows a button only; the token is spent when the button is pressed. */
export default async function ConfirmSignIn({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  const callback = safeCallback(link, requestOrigin(await headers()));
  return (
    <Shell footer={false}>
      <PageHero lead="Back To The" hl="Board Room" sub="One click and you're in." />
      <div className="wrap max-w-[440px] pb-24 pt-6">
        <div className="border border-line bg-white p-6 sm:p-8 shadow-[6px_6px_0_0_#010101]">
          {callback ? (
            <form method="post" action="/login/confirm/go" className="space-y-4 text-center">
              <input type="hidden" name="link" value={callback} />
              <button type="submit" className="btn btn-ink w-full">Sign in</button>
              <p className="text-sm text-ink/60">This link works once and expires in 24 hours.</p>
            </form>
          ) : (
            <div className="space-y-3 text-center text-sm">
              <p>This sign-in link isn&apos;t complete. Ask for a new one.</p>
              <Link href="/login" className="btn btn-ink">Email me a new link</Link>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
