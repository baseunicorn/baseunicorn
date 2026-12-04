/**
 * Auth.js (next-auth v5). Providers switch on from env:
 *   AUTH_GOOGLE_ID + AUTH_GOOGLE_SECRET  → Google
 *   AUTH_RESEND_KEY (+ AUTH_EMAIL_FROM)  → email magic link
 *   Neither, outside production (or AUTH_ALLOW_PREVIEW_LOGIN=true) → "preview" email-only sign-in for local testing.
 * Auth needs a database; without DATABASE_URL the app runs in stateless preview mode.
 */
import NextAuth, { type NextAuthConfig } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { z } from "zod";
import { db, hasDb } from "@baseunicorn/core/db";
import { confirmLink, signInEmail } from "./signin-link";

export const authProviders = {
  google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  email: Boolean(process.env.AUTH_RESEND_KEY),
  preview:
    hasDb() &&
    !(process.env.AUTH_GOOGLE_ID || process.env.AUTH_RESEND_KEY) &&
    (process.env.NODE_ENV !== "production" || process.env.AUTH_ALLOW_PREVIEW_LOGIN === "true"),
};
export const authEnabled = () => hasDb() && (authProviders.google || authProviders.email || authProviders.preview);

function providers(): Provider[] {
  const list: Provider[] = [];
  if (authProviders.google) list.push(Google);
  if (authProviders.email)
    list.push(
      Resend({
        apiKey: process.env.AUTH_RESEND_KEY,
        from: process.env.AUTH_EMAIL_FROM ?? "BaseUnicorn <login@baseunicorn.com>",
        // The email links to /login/confirm (a button), not straight to the one-time callback: scanners open links
        // before people do and used the token up (lib/signin-link.ts).
        async sendVerificationRequest({ identifier, url, provider }) {
          const mail = signInEmail(confirmLink(url), new URL(url).host);
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ from: provider.from, to: identifier, subject: mail.subject, html: mail.html, text: mail.text }),
          });
          if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
        },
      }),
    );
  if (authProviders.preview)
    list.push(
      Credentials({
        id: "preview",
        name: "Preview sign-in",
        credentials: { email: { label: "Email", type: "email" } },
        async authorize(raw) {
          const parsed = z.object({ email: z.string().email() }).safeParse(raw);
          if (!parsed.success) return null;
          const email = parsed.data.email.toLowerCase();
          const user = await db().user.upsert({ where: { email }, update: {}, create: { email } });
          return { id: user.id, email: user.email, name: user.name };
        },
      }),
    );
  return list;
}

const config: NextAuthConfig = {
  adapter: hasDb() ? PrismaAdapter(db()) : undefined,
  session: { strategy: "jwt" },
  providers: providers(),
  pages: { signIn: "/login", verifyRequest: "/login?check=1", error: "/login" },
  trustHost: true,
  // `||`, not `??`: a blank AUTH_SECRET= line from .env.example must count as unset.
  secret: process.env.AUTH_SECRET || (process.env.NODE_ENV !== "production" ? "dev-only-baseunicorn-secret" : undefined),
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) session.user.id = String(token.uid);
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(config);

/** Current user id, or null. Safe to call when auth is disabled. */
export async function currentUserId(): Promise<string | null> {
  if (!authEnabled()) return null;
  try {
    const s = await auth();
    return (s?.user?.id as string | undefined) ?? null;
  } catch {
    return null;
  }
}
