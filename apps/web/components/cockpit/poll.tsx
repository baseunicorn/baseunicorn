"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-renders the current server page every `ms` while the tab is visible (ARCHITECTURE §11: poll, no websockets). */
export function Poll({ ms = 3000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, ms);
    return () => clearInterval(id);
  }, [router, ms]);
  return null;
}
