"use client";
import { signOut } from "next-auth/react";
export function SignOut() {
  return <button onClick={() => signOut({ callbackUrl: "/" })} className="label text-xs text-ink/50 underline hover:text-ink">sign out</button>;
}
