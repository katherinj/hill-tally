"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/**
 * Query strings are dropped before anything is sent, because lookups put a visitor's ZIP code or
 * street address there.
 */
function withoutQuery<T extends { url: string }>(event: T): T {
  return { ...event, url: event.url.split(/[?#]/)[0] };
}

/** Vercel page-view counts and page-speed measurements. */
export function SiteAnalytics() {
  return (
    <>
      <Analytics beforeSend={withoutQuery} />
      <SpeedInsights beforeSend={withoutQuery} />
    </>
  );
}
