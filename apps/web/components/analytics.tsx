"use client";
import type { PostHog } from "posthog-js";
import { useEffect } from "react";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

/**
 * PostHog is loaded on demand, after the page is interactive and only when a key is set, so the
 * analytics library never ships in a page's first-load bundle.
 */
let ph: PostHog | null = null;

export function Analytics() {
  useEffect(() => {
    if (!KEY || ph) return;
    const load = () =>
      import("posthog-js").then(({ default: posthog }) => {
        if (!posthog.__loaded) posthog.init(KEY, { api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com", capture_pageview: true, persistence: "localStorage+cookie" });
        ph = posthog;
      });
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load);
    else setTimeout(load, 1500);
  }, []);
  return null;
}

export type TrackEvent = "kit_started" | "kit_completed" | "signup" | "hire_company" | "approval_decided" | "pricing_view" | "waitlist_join" | FunnelEvent;
/** Free-tool funnel (ARCHITECTURE §1.3): run → view → save → next step (kit → audit → connect store). */
export type FunnelEvent = "tool_run" | "tool_result_view" | "tool_saved" | "tool_shared" | "funnel_next" | "audit_started" | "audit_completed" | "connect_store_click" | "leak_check_run";
export function track(event: TrackEvent, props?: Record<string, unknown>) {
  if (KEY && ph?.__loaded) ph.capture(event, props);
}
