import type { MetadataRoute } from "next";
import { EXPLAINERS } from "@/content/learn";
import { billPath } from "@/lib/civic";
import { attempt, getRecentBills, isSample } from "@/lib/data";
import { getLegislators } from "@/lib/data/legislators";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

/** Main pages, explainers, every current member of Congress and recently active bills. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${SITE_URL}${path}`;
  const pages: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    ...["/representatives", "/legislation", "/votes"].map((p) => ({ url: url(p), changeFrequency: "daily" as const, priority: 0.8 })),
    { url: url("/learn"), changeFrequency: "monthly", priority: 0.7 },
    ...EXPLAINERS.map((e) => ({ url: url(`/learn/${e.slug}`), lastModified: e.reviewed, changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
  // Sample mode has fictional people and bills, which shouldn't be offered to search engines.
  if (isSample) return pages;
  const [members, bills] = await Promise.all([attempt(getLegislators()), attempt(getRecentBills({ limit: 250 }))]);
  if (members.ok) pages.push(...members.value.map((m) => ({ url: url(`/representatives/${m.bioguideId}`), changeFrequency: "weekly" as const, priority: 0.7 })));
  if (bills.ok)
    pages.push(
      ...bills.value.data.bills.map((b) => ({
        url: url(billPath(b.congress, b.type, b.number)),
        lastModified: b.updateDate,
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
    );
  return pages;
}
