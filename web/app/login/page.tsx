import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";
export const metadata: Metadata = { title: "Log in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ kit?: string; check?: string }> }) {
  const sp = await searchParams;
  return <AuthPage mode="login" kit={sp.kit} check={sp.check !== undefined} // Auth.js appends "?provider=…" to verifyRequest, so check arrives as "1?provider=resend" />;
}
