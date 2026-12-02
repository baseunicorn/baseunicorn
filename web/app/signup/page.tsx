import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";
export const metadata: Metadata = { title: "Sign up" };
export default async function Signup({ searchParams }: { searchParams: Promise<{ kit?: string }> }) {
  const sp = await searchParams;
  return <AuthPage mode="signup" kit={sp.kit} />;
}
