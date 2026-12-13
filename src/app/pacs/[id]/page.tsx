import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate, formatMoney } from "@/i18n/config";
import { districtLabel } from "@/lib/civic";
import { attempt, getPac } from "@/lib/data";
import type { PacRecipient } from "@/lib/data/types";
import { OfficialLink } from "@/components/civic/money-panel";
import { canonical } from "@/lib/site";
import { EmptyState, Panel, PartyDot, SourceNote } from "@/components/civic/primitives";

const SHOWN = 15;
const PAC_ID = /^C\d{8}$/;

export async function generateMetadata({ params }: PageProps<"/pacs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const res = PAC_ID.test(id) ? await attempt(getPac(id)) : null;
  const pac = res?.ok ? res.value.data : null;
  if (!pac) return { title: "PAC" };
  const { t } = await getI18n();
  return { title: pac.name, description: `${t.pac.kinds[pac.kind]}. ${t.pac.kindHelp[pac.kind]}`, ...canonical(`/pacs/${id}`) };
}

export default async function PacPage({ params }: PageProps<"/pacs/[id]">) {
  const { id } = await params;
  if (!PAC_ID.test(id)) notFound();
  const { t, locale } = await getI18n();
  const res = await attempt(getPac(id));
  if (!res.ok) return <EmptyState>{t.pac.unavailable}</EmptyState>;
  const pac = res.value.data;
  if (!pac) notFound();

  const p = t.pac;
  const usd = (n: number) => formatMoney(n, locale);
  const members = pac.recipients.filter((r) => r.member);
  const others = pac.recipients.filter((r) => !r.member);

  return (
    <article className="max-w-3xl space-y-6">
      <header>
        <p className="text-base font-bold text-primary">{p.kinds[pac.kind]}</p>
        <h1 className="mt-1 text-3xl leading-tight font-extrabold wrap-anywhere md:text-4xl">{pac.name}</h1>
        <p className="mt-3 text-lg leading-normal text-body">{p.kindHelp[pac.kind]}</p>
      </header>

      <Panel className="bg-mint">
        <h2 className="text-2xl font-bold">{p.whoTitle}</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {pac.sponsor && (
            <Fact label={p.runBy}>
              <Link href={`/representatives/${pac.sponsor.bioguideId}`} className="text-primary underline underline-offset-4">
                {pac.sponsor.name}
              </Link>
            </Fact>
          )}
          {pac.linkedTo && <Fact label={p.linkedTo}>{pac.linkedTo}</Fact>}
          <Fact label={p.type}>{p.kinds[pac.kind]}</Fact>
          {pac.lobbyist && <Fact label={p.lobbyist}>{p.lobbyistYes}</Fact>}
          {pac.website && (
            <Fact label={p.website}>
              <a href={pac.website} target="_blank" rel="noreferrer nofollow" className="text-primary underline underline-offset-4 wrap-anywhere">
                {new URL(pac.website).hostname}
              </a>
            </Fact>
          )}
        </dl>
        <OfficialLink href={pac.url}>{t.money.fecLink}</OfficialLink>
      </Panel>

      {pac.totals && (
        <Panel>
          <h2 className="text-2xl font-bold">{p.moneyTitle}</h2>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: t.money.raised, value: pac.totals.raised },
              { label: t.money.spent, value: pac.totals.spent },
              { label: t.money.cash, value: pac.totals.cash },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-card px-4 py-3">
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 font-heading text-xl font-bold tabular-nums">{usd(s.value)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            {fmt(t.money.period, { start: formatDate(pac.totals.start, locale), end: formatDate(pac.totals.end, locale) })}
          </p>
        </Panel>
      )}

      <Panel>
        <h2 className="text-2xl font-bold">{p.gaveTitle}</h2>
        {pac.recipients.length ? (
          <>
            <p className="mt-1 text-base text-body">{fmt(p.gaveBody, { start: pac.cycle - 1, end: pac.cycle })}</p>
            {pac.partial && <p className="mt-2 text-sm text-muted-foreground">{p.partial}</p>}
            <Recipients title={p.members} items={members} showAll={p.showAll} usd={usd} />
            <Recipients title={p.others} items={others} showAll={p.showAll} usd={usd} />
          </>
        ) : (
          <p className="mt-2 text-base text-muted-foreground">{p.noRecipients}</p>
        )}
      </Panel>

      <SourceNote sources={res.value.sources} fetchedAt={res.value.fetchedAt} />
    </article>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-base font-bold">{children}</dd>
    </div>
  );
}

function Recipients({ title, items, showAll, usd }: { title: string; items: PacRecipient[]; showAll: string; usd: (n: number) => string }) {
  if (!items.length) return null;
  const rest = items.slice(SHOWN);
  return (
    <section className="mt-6">
      <h3 className="text-xl font-bold">{title}</h3>
      <RecipientList items={items.slice(0, SHOWN)} usd={usd} />
      {rest.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-bold text-primary">{fmt(showAll, { count: items.length })}</summary>
          <RecipientList items={rest} usd={usd} />
        </details>
      )}
    </section>
  );
}

function RecipientList({ items, usd }: { items: PacRecipient[]; usd: (n: number) => string }) {
  return (
    <ul className="mt-3 divide-y rounded-xl bg-card px-4">
      {items.map((r, i) => (
        <li key={`${r.member?.bioguideId ?? r.name}-${i}`} className="flex min-h-12 items-center justify-between gap-4 py-2">
          {r.member ? (
            <Link href={`/representatives/${r.member.bioguideId}`} prefetch={false} className="min-w-0 text-base font-bold underline-offset-4 hover:underline">
              {r.name}{" "}
              <span className="inline-flex items-center gap-1.5 text-sm font-normal text-muted-foreground">
                <PartyDot party={r.member.party} />
                {r.member.party}-{districtLabel(r.member.state, r.member.chamber === "house" ? (r.member.district ?? 0) : undefined)}
              </span>
            </Link>
          ) : (
            <span className="min-w-0 text-base wrap-anywhere">{r.name}</span>
          )}
          <span className="shrink-0 text-base font-bold tabular-nums">{usd(r.amount)}</span>
        </li>
      ))}
    </ul>
  );
}
