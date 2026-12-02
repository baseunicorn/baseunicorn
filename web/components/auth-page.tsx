import Link from "next/link";
import { Header } from "@/components/header";
import { authEnabled, authProviders } from "@/lib/auth";
import { AuthForm } from "./auth-form";

export function AuthPage({ mode, kit, check }: { mode: "login" | "signup"; kit?: string; check?: boolean }) {
  const callbackUrl = kit ? `/app/claim?kit=${encodeURIComponent(kit)}` : "/app";
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="eyebrow text-muted">{mode === "signup" ? "Create your account" : "Welcome back"}</div>
          <h1 className="display text-6xl sm:text-7xl mt-4">{mode === "signup" ? <>Take your seat <em>on the board.</em></> : <>Back to the <em>board room.</em></>}</h1>
          <p className="mt-4 text-muted text-lg max-w-md">{kit ? "Sign in to save this brand kit and hire your company." : "Your kits, your brands and every approval waiting for you."}</p>
        </div>
        <div className="ledger p-6 sm:p-8 max-w-md w-full lg:justify-self-end">
          {check ? (
            <div className="text-center space-y-3">
              <span className="stamp text-mint text-lg">sent</span>
              <p className="mt-4">Check your inbox for a sign-in link.</p>
            </div>
          ) : authEnabled() ? (
            <>
              <AuthForm providers={authProviders} callbackUrl={callbackUrl} mode={mode} />
              <p className="mt-5 text-center text-sm text-muted">
                {mode === "signup" ? <>Have an account? <Link className="underline" href={`/login${kit ? `?kit=${kit}` : ""}`}>Log in</Link></> : <>New here? <Link className="underline" href={`/signup${kit ? `?kit=${kit}` : ""}`}>Create an account</Link></>}
              </p>
            </>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="font-semibold text-base">Accounts aren&apos;t switched on for this deployment yet.</p>
              <p className="text-muted">Saving kits needs a database and a sign-in provider. Your kit is still safe in its link — bookmark it. Self-hosting? Set <code className="font-mono">DATABASE_URL</code> and <code className="font-mono">AUTH_SECRET</code> (see <Link className="underline" href="/oss">the self-host guide</Link>).</p>
              {kit && <Link href={`/kit/${kit}`} className="btn btn-ink mt-2">Back to my kit</Link>}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
