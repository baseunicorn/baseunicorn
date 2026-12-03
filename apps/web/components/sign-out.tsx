"use client";
import { signOut } from "next-auth/react";
export function SignOut() {
  return <button onClick={() => signOut({ callbackUrl: "/" })} className="label text-xs underline opacity-70 hover:opacity-100">sign out</button>;
}
