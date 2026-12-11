import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate, formatMoney } from "@/i18n/config";
import type { CampaignMoney, Chamber } from "@/lib/data/types";
import { TopPacs } from "./pacs";
import { Panel } from "./primitives";

const FROM = ["large", "small", "pacs", "party", "self", "other"] as const;

/** Campaign money (with numbers, from the FEC) and personal finances (official links only), kept visibly apart. */
export async function MoneyPanel({ campaign, chamber, bioguideId }: { campaign: CampaignMoney | null; chamber: Chamber; bioguideId: string }) {
  const { t, locale } = await getI18n();
  const m = t.money;
  const usd = (n: number) => formatMoney(n, locale);
  const disclosure =
    chamber === "senate"
      ? { href: "https://efdsearch.senate.gov/search/home/", label: m.senateLink }
      : { href: "https://disclosures-clerk.house.gov/FinancialDisclosure/ViewSearch", label: m.houseLink };

  return (
    <Panel>
      <h2 className="text-2xl font-bold">{m.title}</h2>

      <h3 className="mt-5 text-xl font-bold">{m.campaign}</h3>
      <p className="mt-1 text-base text-body">{m.campaignNote}</p>
      {campaign ? (
        <>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: m.raised, value: campaign.raised },
              { label: m.spent, value: campaign.spent },
              { label: m.cash, value: campaign.cash },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-card px-4 py-3">
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">{usd(s.value)}</dd>
              </div>
            ))}
          </dl>
          {campaign.debt > 0 && <p className="mt-3 text-base">{fmt(m.debt, { amount: usd(campaign.debt) })}</p>}

          {campaign.raised > 0 && (
            <>
              <h4 className="mt-6 text-base font-bold">{m.fromTitle}</h4>
              <ul className="mt-2 space-y-3">
                {FROM.filter((k) => campaign.from[k] >= 1).map((k) => (
                  <li key={k}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-base">
                      <span>{m.from[k]}</span>
                      <span className="font-bold tabular-nums">{usd(campaign.from[k])}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (campaign.from[k] / campaign.raised) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {campaign.from.pacs > 0 && (
            // Reading every donation record takes several FEC requests, so it loads after the page.
            <Suspense fallback={<p className="mt-6 text-base text-muted-foreground">{t.common.loading}</p>}>
              <TopPacs bioguideId={bioguideId} chamber={chamber} />
            </Suspense>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            {fmt(m.period, { start: formatDate(campaign.start, locale), end: formatDate(campaign.end, locale) })}
          </p>
          <OfficialLink href={campaign.url}>{m.fecLink}</OfficialLink>
        </>
      ) : (
        <>
          <p className="mt-3 text-base text-muted-foreground">{m.unavailable}</p>
          <OfficialLink href="https://www.fec.gov/data/candidates/">{m.fecLink}</OfficialLink>
        </>
      )}

      <h3 className="mt-8 border-t pt-6 text-xl font-bold">{m.personal}</h3>
      <p className="mt-1 text-base text-body">{m.personalNote}</p>
      <OfficialLink href={disclosure.href}>{disclosure.label}</OfficialLink>
    </Panel>
  );
}

export function OfficialLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-base font-bold text-primary underline-offset-4 hover:underline">
      {children} <ExternalLink className="size-4 shrink-0" aria-hidden />
    </a>
  );
}
