"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { track } from "./analytics";

export function AuthForm({ providers, callbackUrl, mode }: { providers: { google: boolean; email: boolean; preview: boolean }; callbackUrl: string; mode: "login" | "signup" }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (mode === "signup") track("signup", { method: providers.email ? "email" : "preview" });
    if (providers.email) {
      await signIn("resend", { email, callbackUrl });
      return;
    }
    const res = await signIn("preview", { email, callbackUrl, redirect: false });
    if (res?.error) {
      setError("Couldn't sign you in. Check the email and try again.");
      setBusy(false);
    } else {
      window.location.href = callbackUrl;
    }
  };
  return (
    <div className="space-y-4">
      {providers.google && (
        <button onClick={() => { if (mode === "signup") track("signup", { method: "google" }); signIn("google", { callbackUrl }); }} className="btn btn-ink w-full !py-3.5">
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="#fff" d="M21.35 11.1H12v2.9h5.35c-.25 1.45-1.7 4.25-5.35 4.25-3.2 0-5.85-2.65-5.85-5.95S8.8 6.35 12 6.35c1.85 0 3.05.8 3.75 1.45l2.55-2.45C16.7 3.85 14.55 2.9 12 2.9 6.95 2.9 2.9 6.95 2.9 12S6.95 21.1 12 21.1c6.9 0 9.15-4.85 9.15-7.35 0-.5-.05-.9-.1-1.25z"/></svg>
          Continue with Google
        </button>
      )}
      {(providers.email || providers.preview) && (
        <form onSubmit={onEmail} className="space-y-3">
          {providers.google && <div className="text-center font-mono text-xs text-muted">or</div>}
          <input type="email" required className="field" placeholder="you@brand.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
          <button className="btn btn-saffron w-full !py-3.5" disabled={busy}>{busy ? "…" : providers.email ? "Email me a sign-in link" : "Continue"}</button>
          {providers.preview && <p className="hint text-center">Preview sign-in (no email verification) — for local and test deployments only.</p>}
        </form>
      )}
      {error && <p className="text-sm text-rose" role="alert">{error}</p>}
    </div>
  );
}
