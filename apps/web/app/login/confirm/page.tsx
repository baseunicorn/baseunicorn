import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { PageHero, SiteShell } from "@/components/page-shell";
import { requestOrigin, safeCallback } from "@/lib/signin-link";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Landing page for the sign-in email. Shows a button only; the token is spent when the button is pressed. */
export default async function ConfirmSignIn({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  const callback = safeCallback(link, requestOrigin(await headers()));
  return (
    <SiteShell footer={false}>
      <PageHero kicker="Log in" title="Welcome back." sub="One click and you're in." aside={
        <div className="ui-card mx-auto w-full max-w-[440px] p-6 sm:p-8 lg:mr-0">
          {callback ? (
            <form method="post" action="/login/confirm/go" className="space-y-4 text-center">
              <input type="hidden" name="link" value={callback} />
              <button type="submit" className="btn btn-primary w-full">Sign in</button>
              <p className="text-sm text-fg-2">This link works once and expires in 24 hours.</p>
            </form>
          ) : (
            <div className="space-y-3 text-center text-sm">
              <p>This sign-in link isn&apos;t complete. Ask for a new one.</p>
              <Link href="/login" className="btn btn-dark">Email me a new link</Link>
            </div>
          )}
        </div>} />
      <div className="h-16 sm:h-24" />
    </SiteShell>
  );
}
