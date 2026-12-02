"use client";
import { signOut } from "next-auth/react";
export function SignOut() {
  return <button onClick={() => signOut({ callbackUrl: "/" })} className="font-mono text-xs text-muted hover:text-ink">sign out</button>;
}
