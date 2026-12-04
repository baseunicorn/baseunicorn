import Link from "next/link";
import { authEnabled, authProviders } from "@/lib/auth";
import { AuthForm } from "./auth-form";
import { PageHero, Shell } from "./page-shell";

const ERRORS: Record<string, string> = {
  Verification: "That sign-in link was already used or has expired. Enter your email for a new one.",
};

export function AuthPage({ mode, kit, check, error }: { mode: "login" | "signup"; kit?: string; check?: boolean; error?: string }) {
  const callbackUrl = kit ? `/app/claim?kit=${encodeURIComponent(kit)}` : "/app";
  return (
    <Shell footer={false}>
      <PageHero
        lead={mode === "signup" ? "Take Your Seat" : "Back To The"}
        hl={mode === "signup" ? "On The Board" : "Board Room"}
        sub={kit ? "Sign in to save this brand kit as your brand." : "Your kits, your brands and every approval waiting for you."}
      />
      <div className="wrap max-w-[440px] pb-24 pt-6">
        <div className="border border-line bg-white p-6 sm:p-8 shadow-[6px_6px_0_0_#010101]">
          {check ? (
            <div className="space-y-4 text-center">
              <p className="label text-sm text-mint">✓ Link sent</p>
              <p className="text-sm">Check your inbox for a sign-in link.</p>
            </div>
          ) : authEnabled() ? (
            <>
              {error && <p role="alert" className="mb-4 border border-line bg-paper-2 p-3 text-sm">{ERRORS[error] ?? "Sign-in didn't work. Try again, or ask for a new link."}</p>}
              <AuthForm providers={authProviders} callbackUrl={callbackUrl} mode={mode} />
              <p className="mt-6 text-center text-sm text-ink/60">
                {mode === "signup" ? <>Have an account? <Link className="text-ink underline" href={`/login${kit ? `?kit=${kit}` : ""}`}>Log in</Link></> : <>New here? <Link className="text-ink underline" href={`/signup${kit ? `?kit=${kit}` : ""}`}>Create an account</Link></>}
              </p>
            </>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="display text-lg text-ink">Accounts aren&apos;t switched on here yet.</p>
              <p className="text-ink/60">Saving kits needs a database and a sign-in provider. Your kit is still safe in its link — bookmark it. Self-hosting? Set <code className="label">DATABASE_URL</code> and <code className="label">AUTH_SECRET</code> (see <Link className="text-ink underline" href="/oss">the self-host guide</Link>).</p>
              {kit && <Link href={`/kit/${kit}`} className="btn btn-ink mt-2">Back to my kit</Link>}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
