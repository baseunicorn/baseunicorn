import Link from "next/link";
import { authEnabled, authProviders } from "@/lib/auth";
import { AuthForm } from "./auth-form";
import { PageHero, SiteShell } from "./page-shell";

const ERRORS: Record<string, string> = {
  Verification: "That sign-in link was already used or has expired. Enter your email for a new one.",
};

export function AuthPage({ mode, kit, check, error }: { mode: "login" | "signup"; kit?: string; check?: boolean; error?: string }) {
  const callbackUrl = kit ? `/app/claim?kit=${encodeURIComponent(kit)}` : "/app";
  return (
    <SiteShell footer={false}>
      <PageHero
        kicker={mode === "signup" ? "Create an account" : "Log in"}
        title={mode === "signup" ? "Make it yours." : "Welcome back."}
        grey={mode === "signup" ? "Free to start." : undefined}
        sub={kit ? "Sign in to save this brand kit as your brand." : "Your kits, your brands and every approval waiting for you."}
        aside={<div className="ui-card mx-auto w-full max-w-[440px] p-6 sm:p-8 lg:mr-0">
          {check ? (
            <div className="space-y-4 text-center">
              <p className="text-sm font-semibold text-brand">✓ Link sent</p>
              <p className="text-sm">Check your inbox for a sign-in link.</p>
            </div>
          ) : authEnabled() ? (
            <>
              {error && <p role="alert" className="mb-4 rounded-[10px] bg-amber-soft p-3 text-sm text-fg">{ERRORS[error] ?? "Sign-in didn't work. Try again, or ask for a new link."}</p>}
              <AuthForm providers={authProviders} callbackUrl={callbackUrl} mode={mode} />
              <p className="mt-6 text-center text-sm text-fg-2">
                {mode === "signup" ? <>Have an account? <Link className="font-medium text-brand underline underline-offset-4" href={`/login${kit ? `?kit=${kit}` : ""}`}>Log in</Link></> : <>New here? <Link className="font-medium text-brand underline underline-offset-4" href={`/signup${kit ? `?kit=${kit}` : ""}`}>Create an account</Link></>}
              </p>
            </>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="display text-lg text-fg">Accounts aren&apos;t switched on here yet.</p>
              <p className="text-fg-2">Saving kits needs a database and a sign-in provider. Your kit is still safe in its link — bookmark it. Self-hosting? Set <code className="font-mono">DATABASE_URL</code> and <code className="font-mono">AUTH_SECRET</code> (see <Link className="font-medium text-brand underline underline-offset-4" href="/oss">the self-host guide</Link>).</p>
              {kit && <Link href={`/kit/${kit}`} className="btn btn-dark mt-2">Back to my kit</Link>}
            </div>
          )}
        </div>}
      />
      <div className="h-16 sm:h-24" />
    </SiteShell>
  );
}
