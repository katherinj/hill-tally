import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, formatMoney } from "@/i18n/config";
import { attempt, getMemberPacs } from "@/lib/data";
import type { Chamber, PacDonor, PacDonors } from "@/lib/data/types";

const TOP = 10;

/** The biggest PAC donors on a member's page. Streams in after the rest of the page. */
export async function TopPacs({ bioguideId, chamber }: { bioguideId: string; chamber: Chamber }) {
  const { t } = await getI18n();
  const res = await attempt(getMemberPacs(bioguideId, chamber));
  if (!res.ok) return <p className="mt-6 text-base text-muted-foreground">{t.pac.failed}</p>;
  if (!res.value) return null;
  const { donors } = res.value.data;
  return (
    <div className="mt-7">
      <h4 className="text-lg font-bold">{t.pac.listTitle}</h4>
      <p className="mt-1 text-base text-body">{t.pac.listNote}</p>
      {donors.length ? <PacList donors={donors.slice(0, TOP)} /> : <p className="mt-3 text-base text-muted-foreground">{t.pac.none}</p>}
      <PacNotes pacs={res.value.data} />
      {donors.length > TOP && (
        <Link href={`/representatives/${bioguideId}/pacs`} className="mt-2 inline-flex min-h-11 items-center text-base font-bold text-primary underline-offset-4 hover:underline">
          {fmt(t.pac.seeAll, { count: donors.length })} →
        </Link>
      )}
    </div>
  );
}

/** What the list leaves out, when it leaves something out. */
export async function PacNotes({ pacs }: { pacs: PacDonors }) {
  const { t, locale } = await getI18n();
  const behind = !pacs.partial && pacs.total < pacs.reported * 0.99;
  return (
    <div className="mt-2 space-y-1 text-sm text-muted-foreground">
      {pacs.donors.length > 1 && <p>{t.pac.ties}</p>}
      {pacs.partial && <p>{t.pac.partial}</p>}
      {behind && <p>{fmt(t.pac.behind, { listed: formatMoney(pacs.total, locale), total: formatMoney(pacs.reported, locale) })}</p>}
    </div>
  );
}

/** Keeps long official names readable in a list; the PAC's own page shows the full name. */
const shortName = (name: string) => name.replace(/POLITICAL ACTION COMMITTEE/i, "PAC").replace(/\bPAC\s*\(PAC\)/, "PAC");

export async function PacList({ donors }: { donors: PacDonor[] }) {
  const { t, locale } = await getI18n();
  return (
    <ul className="mt-3 divide-y rounded-xl bg-card px-4">
      {donors.map((d) => {
        const body = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block text-base leading-snug font-bold wrap-break-word group-hover:underline underline-offset-4">{shortName(d.name)}</span>
              <span className="block text-sm text-muted-foreground">{t.pac.kinds[d.kind]}</span>
            </span>
            <span className="shrink-0 text-base font-bold tabular-nums">{formatMoney(d.amount, locale)}</span>
          </>
        );
        const cls = "flex min-h-14 items-center gap-4 py-2.5";
        return (
          <li key={d.id ?? d.name}>
            {d.id ? (
              <Link href={`/pacs/${d.id}`} prefetch={false} className={`group ${cls}`}>
                {body}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            ) : (
              <div className={`${cls} pr-8`}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
