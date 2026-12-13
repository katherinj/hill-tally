/** The public address search engines should treat as the one true copy of each page. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.hilltally.com").replace(/\/$/, "");

/** Metadata pointing search engines at the clean URL for a page (no ?zip=, ?page= and so on). */
export const canonical = (path: string) => ({ alternates: { canonical: path } });
