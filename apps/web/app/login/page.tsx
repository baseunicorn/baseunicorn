import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";
export const metadata: Metadata = { title: "Log in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ kit?: string; check?: string; error?: string }> }) {
  const sp = await searchParams;
  // Auth.js appends "?provider=…" to verifyRequest (/login?check=1), so check arrives as "1?provider=resend".
  return <AuthPage mode="login" kit={sp.kit} check={sp.check !== undefined} error={sp.error} />;
}
