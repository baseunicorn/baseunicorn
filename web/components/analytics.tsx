"use client";
import posthog from "posthog-js";
import { useEffect } from "react";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

export function Analytics() {
  useEffect(() => {
    if (!KEY || posthog.__loaded) return;
    posthog.init(KEY, { api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com", capture_pageview: true, persistence: "localStorage+cookie" });
  }, []);
  return null;
}

export type TrackEvent = "kit_started" | "kit_completed" | "signup" | "hire_company" | "approval_decided" | "pricing_view" | "waitlist_join";
export function track(event: TrackEvent, props?: Record<string, unknown>) {
  if (KEY && posthog.__loaded) posthog.capture(event, props);
}
