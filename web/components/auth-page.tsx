import Link from "next/link";
import { authEnabled, authProviders } from "@/lib/auth";
import { AuthForm } from "./auth-form";
import { PageHero, Shell } from "./page-shell";

export function AuthPage({ mode, kit, check }: { mode: "login" | "signup"; kit?: string; check?: boolean }) {
  const callbackUrl = kit ? `/app/claim?kit=${encodeURIComponent(kit)}` : "/app";
  return (
    <Shell footer={false}>
      <PageHero
        lead={mode === "signup" ? "Take Your Seat" : "Back To The"}
        hl={mode === "signup" ? "On The Board" : "Board Room"}
        sub={kit ? "Sign in to save this brand kit and hire your company." : "Your kits, your brands and every approval waiting for you."}
      />
      <div className="wrap max-w-[440px] pb-24">
        <div className="panel p-6 sm:p-8 ">
          {check ? (
            <div className="space-y-4 text-center">
              <span className="stamp text-mint">sent</span>
              <p className="text-sm">Check your inbox for a sign-in link.</p>
            </div>
          ) : authEnabled() ? (
            <>
              <AuthForm providers={authProviders} callbackUrl={callbackUrl} mode={mode} />
              <p className="mt-6 text-center text-sm text-ink-2">
                {mode === "signup" ? <>Have an account? <Link className="text-ink underline" href={`/login${kit ? `?kit=${kit}` : ""}`}>Log in</Link></> : <>New here? <Link className="text-ink underline" href={`/signup${kit ? `?kit=${kit}` : ""}`}>Create an account</Link></>}
              </p>
            </>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="display text-[26px] leading-tight text-ink">Accounts aren&apos;t switched on here yet.</p>
              <p className="text-ink-2">Saving kits needs a database and a sign-in provider. Your kit is still safe in its link — bookmark it. Self-hosting? Set <code className="label">DATABASE_URL</code> and <code className="label">AUTH_SECRET</code> (see <Link className="text-ink underline" href="/oss">the self-host guide</Link>).</p>
              {kit && <Link href={`/kit/${kit}`} className="btn btn-ink mt-2">Back to my kit</Link>}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
