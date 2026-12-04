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

export type TrackEvent = "kit_started" | "kit_completed" | "signup" | "hire_company" | "approval_decided" | "pricing_view" | "waitlist_join" | FunnelEvent;
/** Free-tool funnel (ARCHITECTURE §1.3): run → view → save → next step (kit → audit → connect store). */
export type FunnelEvent = "tool_run" | "tool_result_view" | "tool_saved" | "tool_shared" | "funnel_next" | "audit_started" | "audit_completed" | "connect_store_click" | "leak_check_run";
export function track(event: TrackEvent, props?: Record<string, unknown>) {
  if (KEY && posthog.__loaded) posthog.capture(event, props);
}
